/* =====================================================================================================================
 * js/objecttypes/escada-acabamentos.js — [297ª rodada, 28/10/2026] ESCADA: TEXTURAS COMO AS DO PISO E GUIAS VISUAIS NO 3D (window.EscadaAcabamentos)
 *
 * Pedidos (verbatim):
 *   "Deve ser possível colocar as mesmas texturas do Piso. Tendo o bocel ativado, deve ser possível coloca uma textura diferente nele. A parte
 *    de cima dos degraus/patamar são como a parte de cima do piso e a parte dos lados dos degraus são como a parte lateral do piso."
 *   "Ao editar valores na escada deve aparecer as guias visuais (linhas e faces) como nos volumes objeto Pilar."
 *
 * TEXTURAS (obj.escadaAcab = { cima, lados, baixo, bocel }): cada uma é um desenho da lista do Piso (lajota 39,4, 30, 60, cerâmica, concreto,
 *   ladrilho com medida, forma de concreto…), "Concreto lavado" (o da borda da placa cesteiro) ou "Concreto aparente liso"; vazio = a cor da
 *   escada, como sempre. A face de cada triângulo decide o desenho: normal para cima = degraus/patamar (como a face de cima do piso); de lado =
 *   espelhos e laterais (como a lateral do piso); para baixo = intradorso/fundo. As coordenadas são as da ESCADA (em metros, giram junto com
 *   ela) — o desenho continua de um degrau para o outro e não depende das UVs de cada peça. O bocel tem o seu próprio desenho em todas as faces.
 * GUIAS (com a escada aberta no painel e o Ver em 3D aberto): o campo em edição decide o que aparece — contorno da escada, faces da medida
 *   editada (largura/profundidade/altura), as pisadas dos degraus, a laje por baixo com a cota da espessura (perpendicular ou vertical), o
 *   patamar, os pilares, o bocel e as faces de cada textura. Amarelo translúcido = faces; laranja = o que está sendo medido; rótulos com o valor.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const EXTRAS = { lavado: 'Concreto lavado (o da borda da placa cesteiro)', concretoLiso: 'Concreto aparente liso' };
  /* [361ª] "Sobre o objeto Escada, ao ativar o patamar, deve ser possível definir um texturas única para ele." — face própria do patamar (em cima) */
  const FACES = { cima: 'Degraus e patamar (em cima)', patamar: 'Patamar (em cima, só ele)', lados: 'Espelhos e laterais', baixo: 'Embaixo (intradorso / fundo)', bocel: 'Bocel' };
  const acabDe = (obj) => (obj && obj.escadaAcab && typeof obj.escadaAcab === 'object' ? obj.escadaAcab : {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** textura de um desenho: { mapa (metros → UV pela matriz da textura), cor } ou null */
  function texDe(engine, obj, chave) {
    const T = engine.THREE, PC = window.PisoCustom, PR = window.PisosReferencia; if (!chave) return null;
    try {
      if (chave === 'lavado') return PR && PR.concretoLado ? { mapa: PR.concretoLado(T), cor: 0xffffff } : null;
      /* [360ª] "As texturas da parede devem estar presentes para o objeto escada, uma delas é 'Pedra grês'" — 'parede:<material>' (o mesmo desenho
         da parede, em metros) */
      if (String(chave).indexOf('parede:') === 0) {
        const k = chave.slice(7), PF = window.ParedeFaces326;
        if (k === 'gres' && window.ParedeGres282 && ParedeGres282.textura) { const r = ParedeGres282.textura(T, ParedeGres282.cfg({})); if (r) { const t = r.tx.clone(); t.needsUpdate = true; t.repeat.set(1 / (2 * r.cb), 1 / (2 * r.hc)); return { mapa: t, cor: 0xffffff }; } }
        if (PF && PF.TEX359 && PF.TEX359[k] && PF.tex359) { const D = PF.TEX359[k], t = PF.tex359(T, k).clone(); t.needsUpdate = true; t.repeat.set(1 / D.m, 1 / D.m); return { mapa: t, cor: 0xffffff }; }
        if (PF && PF.COR_PAD && PF.COR_PAD[k] != null) return { mapa: null, cor: PF.COR_PAD[k] };
        return null;
      }
      if (chave === 'concretoLiso') return { mapa: window.Materiais284 && Materiais284.texConcretoLiso ? Materiais284.texConcretoLiso(T) : null, cor: window.Materiais284 ? 0xffffff : 0x9c9d98 };
      if (PC && PC.PADROES && PC.PADROES[chave]) {
        const mb = PC.materialPadrao(engine, Object.assign({}, obj, { tipo: 'piso', padrao: chave, acabamento: chave === 'lajota60' ? 'lajota' : 'liso' }), T, '#8a92a3', false);
        const r = { mapa: mb.map || null, cor: mb.color ? mb.color.getHex() : 0xffffff }; if (!mb.map && mb.dispose) try { mb.dispose(); } catch (e) { /* ignora */ }
        return r;
      }
    } catch (e) { console.warn('[297ª] textura da escada', e); }
    return null;
  }
  /** material com desenho por orientação da face, nas coordenadas da escada (uInv = mundo → escada) */
  function material(engine, base, fx, inv, todas) {
    const T = engine.THREE, m = new T.MeshLambertMaterial({ color: base && base.color ? base.color.clone() : new T.Color(0xc0c0c0) });
    const flags = ['cima', 'lados', 'baixo', 'patamar'].map((k) => (fx[k] ? (fx[k].mapa ? 'm' : 'c') : '-')).join('') + (todas ? 't' : '') + (fx.patRect ? fx.patRect.map((v) => v.toFixed(3)).join(',') : '');
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uInv297 = { value: inv };
      let dec = 'uniform mat4 uInv297; varying vec3 vPw297; varying vec3 vNw297;\n', cod = '  { vec3 pl = (uInv297 * vec4(vPw297, 1.0)).xyz; vec3 nl = normalize(mat3(uInv297) * normalize(vNw297));\n';
      const declarados = new Set();   /* [305ª] "Ao mudar as texturas, nenhuma está sendo aplicada a Escada" — o bocel usa o MESMO desenho nas 3 orientações e cada uma
                                          declarava de novo os uniforms → o shader não compilava e a placa sumia/ficava sem textura. Agora cada uniform é declarado uma vez. */
      const face = (k, cond, uv) => {
        const f = fx[k]; if (!f) return '';
        const novo = !declarados.has(k); declarados.add(k);
        if (novo) { sh.uniforms['uC' + k + '297'] = { value: new T.Color(f.cor != null ? f.cor : 0xffffff) }; dec += 'uniform vec3 uC' + k + '297;\n'; }
        let s = '    if (' + cond + ') { vec3 c = uC' + k + '297;';
        if (f.mapa) { if (novo) { f.mapa.updateMatrix(); sh.uniforms['tM' + k + '297'] = { value: f.mapa }; sh.uniforms['mM' + k + '297'] = { value: f.mapa.matrix.clone() }; dec += 'uniform sampler2D tM' + k + '297; uniform mat3 mM' + k + '297;\n'; } s += ' c *= texture2D(tM' + k + '297, (mM' + k + '297 * vec3(' + uv + ', 1.0)).xy).rgb;'; }
        return s + ' diffuseColor.rgb = c; }\n';
      };
      const uvLado = 'vec2(abs(nl.x) > abs(nl.z) ? pl.z : pl.x, pl.y)';
      if (todas) cod += face('cima', 'nl.y > 0.5', 'pl.xz') + face('cima', 'nl.y < -0.5', 'pl.xz') + face('cima', 'abs(nl.y) <= 0.5', uvLado);
      else cod += face('cima', 'nl.y > 0.5', 'pl.xz') + face('baixo', 'nl.y < -0.5', 'pl.xz') + face('lados', 'abs(nl.y) <= 0.5', uvLado);
      if (!todas && fx.patamar && fx.patRect) { const [x0, x1, z0, z1, y1] = fx.patRect.map((v) => v.toFixed(4)); cod += face('patamar', 'nl.y > 0.5 && pl.x >= ' + x0 + ' && pl.x <= ' + x1 + ' && pl.z >= ' + z0 + ' && pl.z <= ' + z1 + ' && pl.y >= ' + y1 + ' - 0.02', 'pl.xz'); }   /* [361ª] o patamar por cima do "Degraus e patamar" */
      cod += '  }\n';
      sh.vertexShader = 'varying vec3 vPw297; varying vec3 vNw297;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPw297 = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw297 = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = dec + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + cod);
    };
    m.customProgramCacheKey = () => 'esc297' + flags;
    m.userData.escAcab297 = true; return m;
  }
  /** chamado pelo construtor da escada (js/objecttypes/escada.js) depois de montar as peças */
  function aplicar(engine, obj, meshes, rotY, baseY) {
    const A = acabDe(obj); if (!A.cima && !A.lados && !A.baixo && !A.bocel && !A.patamar) return;
    const T = engine.THREE, M = new T.Matrix4().makeRotationY(rotY).setPosition(obj.x || 0, baseY || 0, obj.y || 0), inv = M.clone().invert();
    const fx = { cima: texDe(engine, obj, A.cima), lados: texDe(engine, obj, A.lados), baixo: texDe(engine, obj, A.baixo), patamar: texDe(engine, obj, A.patamar) };
    if (fx.patamar) { try { const L = window.EscadaModelos && EscadaModelos.layoutPatamar ? EscadaModelos.layoutPatamar(obj) : null, q = L && L.patamar; if (q) fx.patRect = [Math.min(q.x0, q.x1), Math.max(q.x0, q.x1), Math.min(q.z0, q.z1), Math.max(q.z0, q.z1), q.topo]; else fx.patamar = null; } catch (e) { fx.patamar = null; } }
    const corpo = meshes.find((m) => !m.userData.bocel297), bocel = meshes.find((m) => m.userData.bocel297);
    const mC = fx.cima || fx.lados || fx.baixo || fx.patamar ? material(engine, corpo && corpo.material, fx, inv, false) : null;
    const fb = texDe(engine, obj, A.bocel), mB = fb && bocel ? material(engine, bocel.material, { cima: fb }, inv, true) : null;
    const trocados = new Set();
    meshes.forEach((m) => { const nm = m.userData.bocel297 ? mB : mC; if (!nm) return; if (m.material && !trocados.has(m.material)) trocados.add(m.material); m.material = nm; });
    trocados.forEach((mt) => { if (mt !== mC && mt !== mB && mt.dispose) try { mt.dispose(); } catch (e) { /* ignora */ } });
  }

  /* ───────────────────────────── painel ───────────────────────────── */
  function opcoes(v) {
    const PC = window.PisoCustom, L = [['', 'Cor da escada (sem desenho)']];
    Object.keys(EXTRAS).forEach((k) => L.push([k, EXTRAS[k]]));
    if (PC && PC.PADROES) Object.keys(PC.PADROES).forEach((k) => { if (k !== 'nenhum') L.push([k, PC.PADROES[k]]); });
    /* [360ª] texturas da parede */
    const PF = window.ParedeFaces326; if (window.ParedeGres282) L.push(['parede:gres', '🧱 Parede: Pedra grês']);
    if (PF && PF.TEX359 && PF.MATS) PF.MATS.forEach(([k, r]) => { if (PF.TEX359[k]) L.push(['parede:' + k, '🧱 Parede: ' + r]); });
    return L.map(([k, r]) => '<option value="' + k + '"' + (k === (v || '') ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
  }
  function painelHtml(obj) {
    const A = acabDe(obj), EM = window.EscadaModelos, bc = EM && EM.temBocel && EM.temBocel(obj);
    const linha = (k) => '<label class="map-panel-field" title="' + esc(k === 'cima' ? 'Como a face de cima do Piso: as pisadas dos degraus e o patamar.' : k === 'patamar' ? 'Um desenho só para a face de cima do patamar (por cima do "Degraus e patamar").' : k === 'lados' ? 'Como a lateral do Piso: os espelhos (frente dos degraus) e os lados da escada.' : k === 'baixo' ? 'O fundo: a laje inclinada (intradorso), o plissado ou a laje do patamar, vistos de baixo.' : 'A placa do bocel (todas as faces).') + '"><span>' + FACES[k] + '</span><select id="esc-tex-' + k + '">' + opcoes(A[k]) + '</select></label>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🎨 Acabamento da escada (desenhos do Piso)</div>'
      + linha('cima') + (EM && EM.layoutPatamar && (() => { try { const L = EM.layoutPatamar(obj); return !!(L && L.patamar); } catch (e) { return false; } })() ? linha('patamar') : '<div style="font-size:11px;opacity:.7">Ligue o patamar entre lances para escolher um desenho só para ele.</div>') + linha('lados') + linha('baixo') + (bc ? linha('bocel') : '<div style="font-size:11px;opacity:.7">Ligue "Bocel nos degraus" para escolher um desenho próprio para ele.</div>') + '</div>';
  }
  function ligarPainel(panel, obj, ctx, salvar) {
    Object.keys(FACES).forEach((k) => {
      const el = panel.querySelector('#esc-tex-' + k); if (!el) return;
      el.addEventListener('change', () => { const vivo = (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj, A = Object.assign({}, acabDe(vivo)); if (el.value) A[k] = el.value; else delete A[k]; salvar({ escadaAcab: Object.keys(A).length ? A : null }); });
    });
  }

  /* ───────────────────────────── guias visuais no 3D ───────────────────────────── */
  const G = { alvo: null, t: 0 };
  /** campo do painel → o que mostrar */
  function campoDe(el) {
    const id = (el && el.id) || '';
    if (id === 'obj-largura' || id === 'obj-profundidade' || id === 'obj-altura') return 'dim:' + id.slice(4);
    if (id === 'obj-escada-degraus' || id === 'obj-escada-curva' || id === 'obj-escada-lance' || id === 'obj-escada-leque' || id === 'obj-escada-modelo') return 'degraus';
    if (id === 'obj-esc-baixo' || id === 'obj-esc-esp' || id === 'obj-esc-esp-modo') return 'espessura';
    if (id === 'obj-escada-bocel' || id === 'obj-escada-saliencia' || id === 'esc-tex-bocel' || id.indexOf('obj-escada-bocel-') === 0) return 'bocel';   /* [305ª] + medidas/posição do bocel */
    if (id.indexOf('esc-tex-') === 0) return id.slice(8);
    if (id.indexOf('escpl') === 0 || (el.closest && el.closest('#esc282-pil, [data-itens-id="esc282-pil"]'))) return 'pilares';
    if (id.indexOf('obj-esc-pat') === 0) return 'patamar';
    return null;
  }
  function ligarGuias(panel, obj, ctx) {
    if (!ctx || !ctx._engine || !panel) return;
    const campo = G.alvo && G.alvo.id === obj.id ? G.alvo.campo : 'geral';
    G.alvo = { panel, id: obj.id, ctx, campo };
    const marcar = (e) => { const c = campoDe(e.target); if (c && G.alvo && G.alvo.panel === panel) { G.alvo.campo = c; passo(); } };
    panel.addEventListener('focusin', marcar); panel.addEventListener('input', marcar); panel.addEventListener('change', () => setTimeout(passo, 60));
    if (!G.t) G.t = setInterval(passo, 300);
    passo();
  }
  function limpar(eng) {
    const T = eng && eng._group; if (!T) return; const fora = [];
    T.children.forEach((o) => { if (o.userData && o.userData.escGuia297) fora.push(o); });
    fora.forEach((o) => { T.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); });
  }
  function rotulo(T, txt, cor) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), fs = 40; g.font = 'bold ' + fs + 'px sans-serif'; const w = Math.ceil(g.measureText(txt).width) + 24; cv.width = w; cv.height = fs + 20;
    g.font = 'bold ' + fs + 'px sans-serif'; g.fillStyle = 'rgba(17,24,39,.82)'; g.fillRect(0, 0, w, cv.height); g.fillStyle = cor || '#fde047'; g.textBaseline = 'middle'; g.fillText(txt, 12, cv.height / 2 + 2);
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); const h = 0.11; s.scale.set(h * w / cv.height, h, 1); s.renderOrder = 1001; return s;
  }
  const fmt = (m) => (m >= 1 ? (Math.round(m * 100) / 100).toFixed(2).replace('.', ',') + ' m' : (Math.round(m * 1000) / 10).toString().replace('.', ',') + ' cm');
  function passo() {
    const a = G.alvo, eng = a && a.ctx && a.ctx._engine;
    const aberto = a && a.panel.isConnected && a.panel.style.display !== 'none' && a.panel.getClientRects().length > 0 && (!a.panel.dataset.entityId || a.panel.dataset.entityId === String(a.id));
    if (!aberto || !eng || !eng._group) { if (eng) limpar(eng); if (!aberto) { clearInterval(G.t); G.t = 0; G.alvo = null; } return; }
    const obj = ((a.ctx._map && a.ctx._map.objects) || []).find((o) => o.id === a.id); if (!obj || obj.tipo !== 'escada') { limpar(eng); return; }
    const malhas = []; eng._group.children.forEach((m) => { if (m.isMesh && m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === obj.id) malhas.push(m); });
    if (!malhas.length) return;
    const chave = JSON.stringify([a.campo, obj.x, obj.y, obj.angulo, obj.largura, obj.profundidade, obj.altura, obj.elevacao, obj.escadaDegraus, obj.escadaCurva, obj.escadaLance, obj.escadaDegrausCurva, obj.escadaBaixo, obj.escadaEspessura, obj.escadaEspessuraModo, obj.escadaPatamar, obj.escadaBocel, obj.escadaModelo, obj.escadaBocelSaliencia, obj.escadaBocelDim, obj.escadaAcab, malhas.map((m) => m.id).join(',')]);   /* [305ª] "A cada alteração nos campos, os destaques visuais devem ser atualizados para acompanhar as mudanças" — + medidas do bocel, texturas e a malha nova (reconstruída) */
    const ja = eng._group.children.find((o) => o.userData && o.userData.escGuia297);
    if (ja && ja.userData.chave === chave) return; limpar(eng);
    try { desenhar(eng, obj, malhas, a.campo, chave); } catch (e) { console.warn('[297ª] guias da escada', e); }
  }
  function desenhar(eng, obj, malhas, campo, chave) {
    const T = eng.THREE, EM = window.EscadaModelos, raiz = new T.Group(); raiz.userData = { escGuia297: true, chave, semPick: true };
    const W = Math.max(0.05, obj.largura || 1.3), P = Math.max(0.05, obj.profundidade || 3), H = Math.max(0.05, obj.altura || obj.alturaEscada || 2), n = Math.max(1, Math.round(obj.escadaDegraus) || 11);
    const pk = malhas[0].userData.pick, baseY = (pk && pk.pos ? pk.pos.y : 0) - H / 2;
    const loc = new T.Group(); loc.position.set(obj.x || 0, baseY, obj.y || 0); loc.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo) : -(obj.angulo || 0); raiz.add(loc);
    const AM = 0xfacc15, LA = 0xf97316;
    const mFace = (c, op) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op || 0.22, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mLinha = (c) => new T.LineBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.95 });
    const linhas = (pts, c, alvo) => { const g = new T.BufferGeometry().setFromPoints(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))); const l = new T.LineSegments(g, mLinha(c)); l.renderOrder = 1000; (alvo || loc).add(l); return l; };
    const caixa = (x0, x1, y0, y1, z0, z1, c, op) => { const g = new T.BoxGeometry(Math.max(0.002, x1 - x0), Math.max(0.002, y1 - y0), Math.max(0.002, z1 - z0)); const m = new T.Mesh(g, mFace(c, op)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); loc.add(m); const e = new T.LineSegments(new T.EdgesGeometry(g), mLinha(c)); e.position.copy(m.position); e.renderOrder = 1000; loc.add(e); };
    const poligono = (poly, y, c, op) => { const sh = new T.Shape(); poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, mFace(c, op)); m.position.y = y + 0.003; loc.add(m); const seg = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; seg.push([p[0], y + 0.004, p[1]], [q[0], y + 0.004, q[1]]); }); linhas(seg, c); };
    const etiqueta = (txt, x, y, z, c) => { const s = rotulo(T, txt, c); s.position.set(x, y, z); loc.add(s); };
    /* contorno da escada (sempre) */
    { const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, H, P)), new T.LineBasicMaterial({ color: AM, depthTest: false, transparent: true, opacity: 0.45 })); e.position.y = H / 2; e.renderOrder = 999; loc.add(e); }
    const degraus = EM.especial && EM.especial(obj) ? (EM.degrausGerais ? EM.degrausGerais(obj) : []) : Array.from({ length: n }, (_, i) => ({ poly: [[-W / 2, -P / 2 + P / n * i], [W / 2, -P / 2 + P / n * i], [W / 2, -P / 2 + P / n * (i + 1)], [-W / 2, -P / 2 + P / n * (i + 1)]], topo: H / n * (i + 1), tipo: 'reto' }));
    /* triângulos das peças por orientação (em coordenadas do mundo) — para "em cima / lados / embaixo" */
    const faces = (filtro, c) => {
      const pos = [], v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], nn = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
      malhas.forEach((m) => { if (m.userData.bocel297 && filtro !== 'bocel') return; if (!m.userData.bocel297 && filtro === 'bocel') return; const g = m.geometry, p = g.attributes.position, idx = g.index; m.updateMatrixWorld(true);
        const cnt = idx ? idx.count : p.count; for (let i = 0; i + 2 < cnt; i += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, idx ? idx.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
          nn.crossVectors(e1.subVectors(v[1], v[0]), e2.subVectors(v[2], v[0])); const l = nn.length(); if (l < 1e-10) continue; nn.divideScalar(l);
          const ok = filtro === 'cima' ? nn.y > 0.5 : filtro === 'baixo' ? nn.y < -0.5 : filtro === 'lados' ? Math.abs(nn.y) <= 0.5 : true; if (!ok) continue;
          for (let k = 0; k < 3; k++) pos.push(v[k].x + nn.x * 0.003, v[k].y + nn.y * 0.003, v[k].z + nn.z * 0.003); } });
      if (!pos.length) return 0; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const mm = new T.Mesh(g, mFace(c, 0.3)); mm.renderOrder = 998; raiz.add(mm);
      const e = new T.LineSegments(new T.EdgesGeometry(g, 20), mLinha(c)); e.renderOrder = 1000; raiz.add(e); return pos.length / 9;
    };
    if (campo.indexOf('dim:') === 0) {
      const k = campo.slice(4);
      if (k === 'largura') { poligono([[-W / 2, -P / 2], [W / 2, -P / 2], [W / 2, -P / 2 + 0.002], [-W / 2, -P / 2 + 0.002]], 0, LA, 0.6); linhas([[-W / 2, 0.01, -P / 2 - 0.05], [W / 2, 0.01, -P / 2 - 0.05], [-W / 2, 0.01, -P / 2], [-W / 2, 0.01, -P / 2 - 0.08], [W / 2, 0.01, -P / 2], [W / 2, 0.01, -P / 2 - 0.08]], LA); etiqueta('Largura ' + fmt(W), 0, 0.12, -P / 2 - 0.12, '#fdba74'); }
      if (k === 'profundidade') { linhas([[W / 2 + 0.05, 0.01, -P / 2], [W / 2 + 0.05, 0.01, P / 2], [W / 2, 0.01, -P / 2], [W / 2 + 0.08, 0.01, -P / 2], [W / 2, 0.01, P / 2], [W / 2 + 0.08, 0.01, P / 2]], LA); etiqueta('Profundidade ' + fmt(P), W / 2 + 0.15, 0.12, 0, '#fdba74'); }
      if (k === 'altura') { linhas([[W / 2 + 0.05, 0, P / 2], [W / 2 + 0.05, H, P / 2], [W / 2, 0, P / 2], [W / 2 + 0.08, 0, P / 2], [W / 2, H, P / 2], [W / 2 + 0.08, H, P / 2]], LA); etiqueta('Altura ' + fmt(H), W / 2 + 0.15, H / 2, P / 2, '#fdba74'); }
      degraus.forEach((d) => poligono(d.poly, d.topo, AM, 0.12));
    } else if (campo === 'degraus') {
      degraus.forEach((d, i) => poligono(d.poly, d.topo, d.tipo === 'leque' ? LA : AM, d.pat ? 0.4 : 0.25));
      const d0 = degraus[Math.min(1, degraus.length - 1)]; if (d0) { let cx = 0, cz = 0; d0.poly.forEach(([x, z]) => { cx += x; cz += z; }); etiqueta(n + ' degraus · espelho ' + fmt(H / n), cx / d0.poly.length, d0.topo + 0.15, cz / d0.poly.length); }
    } else if (campo === 'espessura') {
      const nb = faces('baixo', AM), bx = EM.baixoDe ? EM.baixoDe(obj) : 'macico', t = EM.espessuraDe ? EM.espessuraDe(obj) : 0.12, vert = EM.espVertical && EM.espVertical(obj);
      if (bx === 'macico') etiqueta('Maciço: preenchido até o chão (sem laje)', 0, H + 0.15, 0);
      else {
        /* cota da espessura no meio do 1º lance (escada reta ou com patamar): do canto dos degraus até o fundo, na vertical ou na perpendicular */
        const L = EM.layoutPatamar ? EM.layoutPatamar(obj) : null, lan = L ? L.lances[0] : (EM.lanceReto && !EM.curvaDe(obj) ? EM.lanceReto(obj) : null);
        if (lan && lan.elems.length > 1 && bx === 'intradorso') {
          const g1 = lan.elems.filter((e) => !e.pat), e0 = g1[0], d = e0.u1 - e0.u0, h = lan.h, k = h / d, im = Math.max(1, Math.floor(g1.length / 2)), um = g1[im].u0, ya = (e0.y - h) + (um - e0.u0) * k;
          const nrm = Math.hypot(1, k), b = vert ? [um, ya - t] : [um + t * k / nrm, ya - t / nrm], cMax = Math.max(lan.a0, lan.a1) + 0.006;
          const P3 = (u, y) => (lan.eixo === 'z' ? [cMax, y, lan.s0 + lan.sent * u] : [lan.s0 + lan.sent * u, y, cMax]);
          const A = P3(um, ya), B = P3(b[0], b[1]);
          linhas([A, B, P3(um - 0.15, ya - 0.15 * k), P3(um + 0.15, ya + 0.15 * k)], LA);
          etiqueta('Espessura ' + fmt(t) + (vert ? ' (vertical)' : ' (⟂ ao intradorso)'), B[0] + 0.1, (A[1] + B[1]) / 2, B[2], '#fdba74');
        } else etiqueta('Espessura ' + fmt(t) + (bx === 'plissado' ? ' (plissado: igual em pisadas e espelhos)' : ''), 0, H + 0.15, 0, '#fdba74');
      }
      if (!nb && bx !== 'macico') etiqueta('(sem fundo visível)', 0, 0.2, 0);
    } else if (campo === 'patamar' || campo === 'pilares') {
      const L = EM.layoutPatamar ? EM.layoutPatamar(obj) : null;
      if (!L || !L.patamar) etiqueta('Ligue "Patamar entre lances"', 0, H + 0.15, 0);
      else {
        const q = L.patamar, y0 = L.pt.cheio ? 0 : q.topo - L.pt.esp;
        if (campo === 'patamar') { caixa(q.x0, q.x1, y0, q.topo, q.z0, q.z1, LA, 0.3); etiqueta('Patamar ' + fmt(q.z1 - q.z0) + ' × ' + fmt(q.x1 - q.x0) + (L.pt.cheio ? ' (preenchido)' : ' · laje ' + fmt(L.pt.esp)), (q.x0 + q.x1) / 2, q.topo + 0.15, (q.z0 + q.z1) / 2, '#fdba74'); }
        else { caixa(q.x0, q.x1, y0, q.topo, q.z0, q.z1, AM, 0.12); (L.pilares || []).forEach((p) => caixa(p.x - p.b / 2, p.x + p.b / 2, p.y0 || 0, p.y1, p.z - p.d / 2, p.z + p.d / 2, LA, 0.35)); etiqueta((L.pilares || []).length + ' pilar(es) sob o patamar', (q.x0 + q.x1) / 2, q.topo + 0.15, (q.z0 + q.z1) / 2, '#fdba74'); }
      }
    } else if (campo === 'bocel') {
      const bs = EM.boceis(obj);
      if (!bs.length) etiqueta('Bocel desligado', 0, H + 0.15, 0);
      else {
        faces('bocel', LA);
        /* [305ª] a placa real (espessura e subida acima da pisada) e as bordas da escada, para conferir o alinhamento do comprimento/deslocamento */
        const B = EM.bocelDe(obj), q0 = bs.find((q) => !q.poly);
        etiqueta('Bocel: placa de ' + fmt(B ? B.esp : 0.02) + ', ' + fmt(EM.saliencia(obj)) + ' acima da pisada' + (q0 ? ' · comprimento ' + fmt(Math.max(q0.x1 - q0.x0, q0.z1 - q0.z0)) : '') + ' (extensão: fora da medida da escada)', 0, H + 0.15, 0, '#fdba74');
        if (q0 && !EM.especial(obj)) linhas([[-W / 2, q0.y1 + 0.004, q0.z0 - 0.06], [-W / 2, q0.y1 + 0.004, q0.z1 + 0.06], [W / 2, q0.y1 + 0.004, q0.z0 - 0.06], [W / 2, q0.y1 + 0.004, q0.z1 + 0.06]], AM);
      }
    } else if (campo === 'cima' || campo === 'lados' || campo === 'baixo') {
      faces(campo, campo === 'cima' ? AM : LA); etiqueta(FACES[campo], 0, H + 0.15, 0);
    } else degraus.forEach((d) => poligono(d.poly, d.topo, AM, 0.08));
    raiz.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });
    eng._group.add(raiz);
  }

  window.EscadaAcabamentos = { aplicar, painelHtml, ligarPainel, ligarGuias, texDe, campoDe, passo };
})();
