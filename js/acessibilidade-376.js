/* =====================================================================================================================
 * js/acessibilidade-376.js — [376ª] MODO ACESSIBILIDADE DO "VER EM 3D" (window.Acess376).
 *
 * Pedido: "Sobre um modo Acessibilidade, produzir desenhos de pequenos ondas sonoras discretas em objetos que emitiram som. Destacar fluxos de ar
 * com partículas indicando o fluxo (como no objeto Ar central). Além de outras implementações desse tipo."
 *
 * O QUE O MODO FAZ (botão ♿ do Ver em 3D, ao lado do 🔊 Som; cada parte liga e desliga sozinha):
 *  1. ONDAS: arcos ((( ))) pequenos em cima do objeto que fez som. A forma também informa, além da cor: arco liso = som comum; arco serrilhado =
 *     alarme; arco tracejado = bicho ou pessoa.
 *  2. LEGENDAS DE SOM no canto, com a direção e a distância; e SETAS na borda da tela para o som que está fora da vista.
 *  3. FLUXO DE AR: rastros claros saindo de ventiladores, ar-condicionado, exaustores, chillers e gabinetes ligados. Frio azul, quente laranja,
 *     ambiente claro. E o CALOR que sobe das velas e das bocas do fogão.
 *  4. ALARME VISUAL: a borda da tela acende devagar (menos de uma vez por segundo, sem piscar forte).
 *  5. LER A MIRA em voz alta e VIBRAR o celular a cada som novo.
 *
 * COMO O SOM CHEGA AQUI: cada módulo que toca algo avisa Acess376.som(quem, {...}) (som curto) ou Acess376.cont(id, quem, {...}) (som que continua,
 * repetido enquanto dura). O UnifiedAudioManager avisa por todos os que passam por ele. Para os demais, a ação da tecla E marca o objeto, e o som que
 * começar logo depois é atribuído a ele. Funciona também com o volume do app em zero ou desligado: quem não ouve costuma deixar mudo.
 * CUSTO: desligado, cada aviso é uma comparação. Ligado: 1 desenho para todas as ondas e 1 para todos os rastros (as 18 saídas de ar mais próximas).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CH = 'catalogo.acess376', V3 = () => window.View3D, AM = () => window.UnifiedAudioManager, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), agora = () => performance.now();
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PAD = { on: false, ondas: true, atraves: false, legendas: true, setas: true, letra: 1, ar: true, calor: true, alarme: true, ler: false, vibrar: false, cores: 'normal', forca: 1 };
  let P = Object.assign({}, PAD); try { P = Object.assign(P, JSON.parse(localStorage.getItem(CH) || '{}')); } catch (e) { /* padrão */ }

  /* ═════════════ categorias: ícone, nome, forma (0 arco, 1 serrilhado, 2 tracejado), cor e cor segura para daltonismo (Okabe e Ito) ═════════════ */
  const CAT = {
    alarmes: ['🚨', 'Alarme', 1, 0xff5a4a, 0xd55e00], personagens: ['💬', 'Personagem', 2, 0xffc46b, 0xe69f00], bichos: ['🐾', 'Bicho', 2, 0xffc46b, 0xe69f00], insetos: ['🦟', 'Insetos', 2, 0xd8e08a, 0xf0e442],
    pc: ['🖥️', 'Computador', 0, 0x8ec5ff, 0x56b4e9], maquinas: ['⚙️', 'Máquina', 0, 0xb9c6d6, 0xdddddd], mecanica: ['⚙️', 'Mecanismo', 0, 0xf0d08a, 0xf0e442], transporte: ['🚆', 'Transporte', 0, 0x9ad0ff, 0x56b4e9],
    musica: ['🎵', 'Música', 0, 0xd7a8ff, 0xcc79a7], instrumentos: ['🎵', 'Instrumento', 0, 0xd7a8ff, 0xcc79a7], telecom: ['📻', 'Rádio ou telefone', 0, 0xd7a8ff, 0xcc79a7], ambiente3d: ['🌳', 'Som do lugar', 0, 0xa8e0b0, 0x009e73],
    agua: ['💧', 'Água', 0, 0x7fd4ff, 0x56b4e9], impacto: ['💥', 'Estrondo', 1, 0xff9a5a, 0xd55e00], efeitos: ['🔊', 'Som', 0, 0xf4f7fb, 0xffffff],
  };
  const catDe = (k) => CAT[k] || CAT.efeitos;

  /* ═════════════ onde está quem fez o som ═════════════ */
  const mapa = () => (V3() && V3()._map) || null; let IDX = null, idxM = null, idxT = 0;
  function objDe(id) { const m = mapa(); if (!m) return null; const t = agora(); if (idxM !== m || t - idxT > 1500 || !IDX) { IDX = new Map(); (m.objects || []).forEach((o) => IDX.set(o.id, o)); idxM = m; idxT = t; } return IDX.get(id) || null; }
  const spec = (o) => { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo]; return R ? (R.modelos[o.modelo] || R.modelos[R.padrao] || null) : null; };
  function medidas(o) { const s = spec(o) || {}; return { w: +o.largura || s.w || 0.4, h: +o.altura || s.h || 0.4, d: +o.profundidade || s.d || 0.4 }; }
  const baseY = (o) => { const m = mapa(); return (+o.elevacao || 0) + (o.piso || 0) * ((m && m.alturaPiso) || 2.8); };
  function nomeDe(o) { if (!o) return ''; const R = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo], n = o.nome || (R && R.rotulo) || String(o.tipo || '').replace(/-?\d+$/, '').replace(/-/g, ' '); const c = String(n).split(/ [—(]|, /)[0].trim(); return c.length > 38 ? c.slice(0, 37) + '…' : c; }
  /** alvo: objeto do mapa, id, {x,y,z}, Object3D ou função → { x, y, z (topo do objeto), o } */
  function ondeEsta(a) {
    if (typeof a === 'function') a = a(); if (!a) return null; if (typeof a === 'string') { a = objDe(a); if (!a) return null; }
    if (a.isObject3D) { const v = a.getWorldPosition(new (V3()._engine.THREE.Vector3)()); return { x: v.x, y: v.y, z: v.z, o: null }; }
    if (a.tipo && a.id) { const o = objDe(a.id) || a; return { x: +o.x || 0, y: baseY(o) + medidas(o).h, z: +o.y || 0, o }; }
    return a.z != null ? { x: +a.x || 0, y: a.y == null ? 1.2 : +a.y, z: +a.z || 0, o: null } : null;
  }

  /* ═════════════ avisos dos módulos ═════════════ */
  const S = new Map(); let nS = 0, semPos = 0;
  const limpo = (t) => String(t || '').replace(/^som do lugar: /, '').replace(/ \d+[.,]\d+$/, '').trim(); const maiusc = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  function texto(rot, w, cat) { const n = w && w.o ? nomeDe(w.o) : ''; rot = limpo(rot); if (!rot) return maiusc(n || catDe(cat)[1]); rot = maiusc(rot); return n && rot.toLowerCase().replace(/-/g, ' ').indexOf(n.toLowerCase().replace(/-/g, ' ').slice(0, 6)) < 0 ? rot + ' · ' + n : rot; }
  function por(k, alvo, opc, cont) {
    const w = ondeEsta(alvo), t = agora(), cat = opc.cat || 'efeitos'; if (alvo && !w) return; let e = S.get(k);
    if (e) { if (w) { e.x = w.x; e.y = w.y; e.z = w.z; } if (!cont && t - e.t0 < 140) { e.t = t; return; } e.t = t; if (!cont) { e.t0 = t; e.n++; } if (opc.rotulo) e.txt = texto(opc.rotulo, w, cat); e.f = opc.forca == null ? 1 : opc.forca; e.vida = opc.vida || e.vida; return; }
    e = { k, cat, cont, x: w ? w.x : 0, y: w ? w.y : 0, z: w ? w.z : 0, pos: !!w, t0: t, t, n: 1, txt: texto(opc.rotulo, w, cat), alc: opc.alcance || (cat === 'alarmes' ? 60 : cat === 'impacto' ? 80 : cat === 'transporte' ? 45 : 18), f: opc.forca == null ? 1 : opc.forca, vida: opc.vida || 1300, id: nS++ };
    S.set(k, e); if (P.vibrar && navigator.vibrate && dist(e) < e.alc) try { navigator.vibrate(cat === 'alarmes' ? [120, 80, 120] : 25); } catch (er) { /* sem motor */ }
  }
  const chave = (a, c) => (typeof a === 'string' ? a : a && a.id ? a.id : a && a.x != null ? Math.round(a.x * 2) + ',' + Math.round(a.z * 2) : 's' + (semPos++ % 8)) + ':' + (c || '');
  let ultAviso = -1e9;
  /** som curto. opc: { rotulo, cat, forca 0..1, alcance (m), vida (ms) } */
  function som(alvo, opc) { if (!P.on) return; opc = opc || {}; ultAviso = agora(); try { por(chave(alvo, opc.cat), alvo, opc, false); } catch (e) { /* o aviso nunca derruba o som */ } }
  /** som que continua: chamar a cada quadro (ou a cada 0,3 s) enquanto durar; para sozinho 0,6 s depois da última chamada */
  function cont(id, alvo, opc) { if (!P.on) return; try { por(id, alvo, opc || {}, true); } catch (e) { /* idem */ } }
  const cam = () => (V3() && V3()._camera) || null, dist = (e) => { const c = cam(); return !c || !e.pos ? 0 : Math.hypot(e.x - c.x, e.y - (c.y || 1.6), e.z - c.z); };

  /* o som que começa logo depois de um E é do objeto do E (só quando o módulo não avisou nada) */
  let acao = null, iniOrig = null;
  function marcar(o) { if (P.on && o) acao = { o, t: agora() }; }
  function ouvirInicios(on) {
    const Q = window.AudioScheduledSourceNode && AudioScheduledSourceNode.prototype; if (!Q) return;
    if (on && !iniOrig) { iniOrig = Q.start; Q.start = function () { const t = agora(); if (acao && t - acao.t < 250 && ultAviso < acao.t) { const o = acao.o; acao = null; som(o, { rotulo: '' }); } return iniOrig.apply(this, arguments); }; } else if (!on && iniOrig) { Q.start = iniOrig; iniOrig = null; }
  }
  (function gancho(n) {
    const I = window.Interacao; if (!I || !I.resolverTodos) { if (n < 100) setTimeout(() => gancho(n + 1), 300); return; } if (I._acess376) return; I._acess376 = true;
    const emb = (r) => { if (P.on && r && r.executar && !r._ac376) { const f = r.executar, o = r.m && r.m.obj; r._ac376 = true; r.executar = function () { marcar(o); return f.apply(this, arguments); }; } return r; };
    const a = I.resolver, b = I.resolverTodos; I.resolver = function (v) { return emb(a.call(this, v)); }; I.resolverTodos = function (v) { const l = b.call(this, v); if (P.on) l.forEach(emb); return l; };
  })(0);

  /* fontes do gerenciador de som: as contínuas ficam numa lista; chuva e vento não têm posição */
  function lerGerenciador() {
    const A = AM(); if (!A) return; const c = cam();
    A.fontes.forEach((f, id) => { if (!f.opc.continuo || /^(pcsis|piano|rele):/.test(id)) return; const p = f.ancora ? f.ancora.position : null, max = f.opc.distMax || 25; if (p && c && Math.hypot(p.x - c.x, p.z - c.z) > max) return;
      const o = typeof f.alvo === 'string' ? objDe(f.alvo) : null; cont('g:' + id, o || p || f.alvo, { cat: f.cat, alcance: Math.min(max, 30), forca: 0.7, rotulo: f.opc.rotulo || (id.indexOf('fan:') === 0 ? 'ventoinha' : id.indexOf('ins:') === 0 ? 'zumbido de insetos' : '') }); });
    const al = A.amb && A.amb.alvo; if (al) { if (al.chuva > 0.04) cont('chuva', null, { rotulo: 'Chuva', cat: 'agua' }); if (al.vento > 0.05) cont('vento', null, { rotulo: 'Vento', cat: 'ambiente3d' }); }
  }

  /* ═════════════ desenho das ondas (1 malha, até 40 símbolos virados para a câmera) ═════════════ */
  const NO = 40; let G = null;
  function criarOndas(T) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(NO * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    const R = { p: at('iP', 3), a: at('iA', 4), c: at('iC', 3) }; g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !P.atraves,
      vertexShader: 'attribute vec3 iP; attribute vec4 iA; attribute vec3 iC; varying vec2 vP; varying vec4 vA; varying vec3 vC; void main(){ vP = position.xy; vA = iA; vC = iC; vec4 v = viewMatrix * vec4(iP, 1.0); v.xyz *= 1.0 - min(0.12, 0.12 / max(0.2, -v.z)); v.xy += position.xy * iA.x; gl_Position = projectionMatrix * v; }',
      /* três arcos de cada lado, andando para fora; a borda escura garante contraste em fundo claro */
      fragmentShader: 'varying vec2 vP; varying vec4 vA; varying vec3 vC; void main(){ float r = length(vP), a = atan(abs(vP.y), abs(vP.x)); if (r > 1.0 || r < 0.16) discard; float f = vA.w; float rr = r; if (f > 0.5 && f < 1.5) rr += (abs(fract(a * 2.6) - 0.5) - 0.25) * 0.30;'
        + ' float d = 9.0, forte = 0.0; for (int k = 0; k < 3; k++) { float u = fract(vA.y + float(k) / 3.0); float R = 0.24 + 0.68 * u; float q = abs(rr - R); if (q < d) { d = q; forte = min(1.0, u * 6.0) * (1.0 - u * u); } }'
        + ' float w = f > 0.5 && f < 1.5 ? 0.030 : 0.040, px = fwidth(r) * 1.2, linha = 1.0 - smoothstep(w, w + px, d), halo = 1.0 - smoothstep(w + 0.03, w + 0.05 + px, d); float ang = 1.0 - smoothstep(0.62, 0.70, a); if (f > 1.5) ang *= step(0.30, fract(a * 3.0 + 0.65));'
        + ' float al = max(linha, halo * 0.45) * ang * forte * vA.z; if (al < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.05, 0.07, 0.1), vC, linha), al); }' });
    const x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 30; x.raycast = () => {}; x.name = 'acess376-ondas'; x.userData = { semPick: true, naoSalvar: true, skip2D: true }; R.x = x; R.g = g; R.m = m; R.cor = new T.Color(); return R;
  }

  /* ═════════════ rastros de ar e de calor (1 nuvem de pontos; a posição é função do tempo, sem estado por partícula) ═════════════ */
  const NF = 18, NP = 34, RA = 5, NR = NF * NP * RA; let FL = [], tF = 0, tFl = 0;
  function criarRastros(T) {
    const g = new T.BufferGeometry(), at = (n, k) => { const a = new T.BufferAttribute(new Float32Array(NR * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }, R = { p: at('position', 3), a: at('aA', 2), c: at('aC', 3) }; g.setDrawRange(0, 0); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 600 } },
      vertexShader: 'attribute vec2 aA; attribute vec3 aC; varying float vA; varying vec3 vC; uniform float uPx; void main(){ vA = aA.x; vC = aC; vec4 v = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(aA.y * uPx / max(0.05, -v.z), 1.5, 22.0); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; gl_FragColor = vec4(mix(vC * 0.45, vC, smoothstep(0.25, 0.12, r)), vA * smoothstep(0.25, 0.14, r)); }' });
    const x = new T.Points(g, m); x.frustumCulled = false; x.renderOrder = 29; x.raycast = () => {}; x.name = 'acess376-ar'; x.userData = { semPick: true, naoSalvar: true, skip2D: true }; R.x = x; R.g = g; R.m = m; return R;
  }
  const FRIO = [0x6fc3ff, 0x56b4e9], QUENTE = [0xff9a4d, 0xe69f00], NEUTRO = [0xe8f4ff, 0xffffff], corF = (c) => c[P.cores === 'dalton' ? 1 : 0];
  /* saída de ar: p = centro da boca (local, a partir do piso do objeto), n = direção, e = meio-tamanho da boca nos dois eixos, L = alcance (m), v = m/s,
     g = queda (+) ou subida (−) ao longo do caminho, abre = quanto o jato alarga, modo: jato | suga | disco | sobe */
  const J = (p, n, e, L, v, cor, q) => Object.assign({ modo: 'jato', p, n, e, L, v, cor, g: 0, abre: 0.25 }, q);
  const TIPOS = {
    ventilador(o, M, k) { if (o.ligado === false) return null; const v = 1.4 + 0.6 * (+o.velocidade || 1); if (/^teto/.test(k)) return [J([0, 0.1, 0], [0, -1, 0], [M.w * 0.46, M.w * 0.46], 2.1, 0.8 + 0.3 * (+o.velocidade || 1), NEUTRO, { modo: 'disco' })]; if (/exaustor/.test(k)) return [J([0, M.h / 2, M.d / 2], [0, 0, 1], [M.w * 0.4, M.h * 0.4], 0.9, 1.2, NEUTRO, { modo: 'suga' })];
      const R = Math.min(M.w, M.h) * 0.42; return [J([0, M.h - Math.min(M.w, M.h) / 2, 0.08], [0, 0, 1], [R, R], 2.6, v, NEUTRO, { no: 'helice', redondo: true })]; },
    'ar-condicionado'(o, M, k) {
      const A = window.ArCond362, s = A ? A.st(o) : { ligado: o.ligado !== false, modo: 'frio', aleta: 45 }; if (!s.ligado) return null; const t = A && A.tipoDe(o), q = /quente|aquec/.test(s.modo || ''), c = /vent/.test(s.modo || '') ? NEUTRO : q ? QUENTE : FRIO, v = { baixa: 0.9, media: 1.3, alta: 1.8 }[s.vent] || 1.3, g = q ? -0.25 : 0.45, a = (s.swing ? 48 + 24 * Math.sin(tF * 0.9) : +s.aleta || 45) * Math.PI / 180;
      if (/condens/.test(k + t)) return [J([-M.w * 0.12, M.h / 2, M.d / 2 + 0.02], [0, 0, 1], [M.h * 0.34, M.h * 0.34], 1.6, 1.6, q ? FRIO : QUENTE, { redondo: true, g: -0.3 })];
      if (/cassete/.test(k + t)) return [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => J([x * M.w * 0.36, -0.01, z * M.d * 0.36], [x * 0.85, -0.53, z * 0.85], x ? [0.03, M.d * 0.28] : [M.w * 0.28, 0.03], 1.7, v, c, { g, n0: 14 }));
      if (/portatil/.test(k + t)) return [J([0, M.h - 0.02, M.d * 0.1], [0, 0.75, 0.66], [M.w * 0.36, 0.05], 1.5, v, c, { g: g * 1.6 }), J([0, M.h * 0.45, -M.d / 2 - 0.82], [0, 0, -1], [0.06, 0.06], 0.9, 1.4, QUENTE, { redondo: true, g: -0.3, n0: 14 })];
      if (/janela/.test(k + t)) return [J([-M.w * 0.15, M.h * 0.6, M.d / 2 + 0.02], [0, 0.1, 1], [M.w * 0.27, M.h * 0.3], 1.9, v, c, { g }), J([0, M.h / 2, -M.d / 2 - 0.02], [0, 0, -1], [M.w * 0.4, M.h * 0.35], 1, 1.4, QUENTE, { g: -0.3, n0: 18 })];
      if (/piso/.test(k + t)) return [J([0, M.h * 0.3, M.d / 2 + 0.02], [0, -0.35, 0.94], [M.w * 0.44, 0.03], 2.4, v, c, { g })];
      return [J([0, 0.03, M.d * 0.3], [0, -Math.sin(a), Math.cos(a)], [M.w * 0.44, 0.02], 2.2, v, c, { g })]; },
    fancoil(o, M) { if ((o.hvac || {}).ligado === false) return null; return [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => J([x * M.w * 0.36, -0.01, z * M.d * 0.36], [x * 0.85, -0.53, z * 0.85], x ? [0.03, M.d * 0.28] : [M.w * 0.28, 0.03], 1.7, 1.2, FRIO, { g: 0.45, n0: 14 })); },
    chiller_ar(o, M) { if ((o.hvac || {}).ligado === false) return null; return [J([0, M.h, 0], [0, 1, 0], [M.w * 0.4, M.d * 0.4], 2.4, 2, QUENTE, { abre: 0.15 })]; },
    chiller362(o, M) { if (o.ligado === false) return null; return [J([0, M.h, 0], [0, 1, 0], [M.w * 0.3, M.d * 0.3], 1.4, 1.5, QUENTE, { abre: 0.15 })]; },
    coifa(o, M) { if (!o.ligado) return null; return [J([0, 0.02, 0], [0, -1, 0], [M.w * 0.42, M.d * 0.4], 0.75, 0.8, QUENTE, { modo: 'suga' })]; },
    secadora(o, M) { if (!o.ligado) return null; return [J([0, M.h * 0.15, -M.d / 2], [0, 0.2, -1], [0.05, 0.05], 0.8, 1.2, QUENTE, { redondo: true, g: -0.3 })]; },
    'secadora-industrial'(o, M) { if (!o.ligado) return null; return [J([0, M.h, -M.d * 0.3], [0, 1, 0], [0.1, 0.1], 1.2, 1.5, QUENTE, { redondo: true })]; },
    vela366(o, M) { if (o.velaAcesa366 === false || +o.velaGasto366 > M.h - 0.009) return null; return [{ calor: true, modo: 'sobe', p: [0, M.h - (+o.velaGasto366 || 0) + 0.035, 0], e: [0.008, 0.008], L: 0.45, v: 0.35, cor: QUENTE, tam: 0.011, n0: 12 }]; },
    fogao(o, M) { const l = (o.fogao && o.fogao.bocas) || o.bocas || null; if (!Array.isArray(l)) return null; const B = bocas(o); return l.map((n, i) => (n && B[i] ? { calor: true, modo: 'sobe', p: [B[i][0], M.h + 0.03, B[i][1]], e: [0.06, 0.06], L: 0.5, v: 0.5, cor: QUENTE, tam: 0.016, n0: 12 } : null)).filter(Boolean); },
  };
  const bocas = (o) => (window.BocasFogao376 ? BocasFogao376(o) : []), ehPC = (o) => { const Q = window.PCSim; if (!Q || Q.classeDe(o.tipo) !== 'desktop') return null; const f = (Q.rt[o.id] || {}).fase; return f && f !== 'desligado' ? f : null; };
  function escolher() {
    const m = mapa(), c = cam(), l = []; FL = []; if (!m || !c || !(P.ar || P.calor)) return;
    (m.objects || []).forEach((o) => { const f = TIPOS[o.tipo], d = Math.hypot(o.x - c.x, o.y - c.z); if (d > 12 || Math.abs(baseY(o) + 1 - (c.y || 1.6)) > 5) return; if (f) l.push([d, o, f]); else if (d < 5 && ehPC(o)) l.push([d, o, null]); });
    l.sort((a, b) => a[0] - b[0]); const eng = V3()._engine; let raizes = null;
    for (const [, o, f] of l) { if (FL.length >= NF) break; const M = medidas(o), R = window.ObjDet && ObjDet.REG[o.tipo], k = String(R && !R.modelos[o.modelo] ? R.padrao : o.modelo || ''); let fs = null;
      try { fs = f ? f(o, M, k) : [J([0, M.h * 0.78, -M.d / 2 - 0.01], [0, 0.1, -1], [0.04, 0.04], 0.45, 0.6, QUENTE, { redondo: true, g: -0.25, tam: 0.012, n0: 14 }), J([0, M.h * 0.35, M.d / 2 + 0.01], [0, 0, 1], [M.w * 0.3, M.h * 0.2], 0.3, 0.4, NEUTRO, { modo: 'suga', tam: 0.012, n0: 12 })]; } catch (e) { fs = null; }
      (fs || []).forEach((q) => { if (FL.length >= NF || !(q.calor ? P.calor : P.ar)) return; q.o = o; q.sem = (String(o.id).charCodeAt(String(o.id).length - 1) || 7) * 0.37 + FL.length;
        if (q.no) { if (!raizes) { raizes = new Map(); (eng._group ? eng._group.children : []).forEach((g) => { const id = g.userData && g.userData.odObjId; if (id) raizes.set(id, g); }); } const g = raizes.get(o.id); if (g) g.traverse((x) => { if (!q.mat && x.userData && x.userData.parte === q.no) q.mat = x; }); }
        FL.push(q); }); }
  }
  const _r = [0, 0, 0]; const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  /** posição local (já somada à boca) da partícula de semente s no ponto u (0..1) do caminho */
  function trilha(q, s, u) {
    const a = rnd(s) * TAU, r = Math.sqrt(rnd(s + 3.3)), e0 = q.redondo || q.modo === 'disco' || q.modo === 'sobe' ? Math.cos(a) * r * q.e[0] : (rnd(s) * 2 - 1) * q.e[0], e1 = q.redondo || q.modo === 'disco' || q.modo === 'sobe' ? Math.sin(a) * r * q.e[1] : (rnd(s + 3.3) * 2 - 1) * q.e[1];
    if (q.modo === 'sobe') { const w = Math.sin(u * 9 + s) * 0.018 * u * (1 + q.e[0] * 6); _r[0] = q.p[0] + e0 * (1 - u * 0.3) + w; _r[1] = q.p[1] + q.L * u; _r[2] = q.p[2] + e1 * (1 - u * 0.3) + Math.cos(u * 7 + s) * 0.012 * u; return _r; }
    if (q.modo === 'disco') { const R0 = Math.hypot(e0, e1), an = Math.atan2(e1, e0) + u * 1.6, R = R0 * (1 - 0.12 * Math.sin(u * Math.PI)) + Math.max(0, u - 0.72) * 3.2, y = u < 0.8 ? u / 0.8 : 1; _r[0] = q.p[0] + Math.cos(an) * R; _r[1] = q.p[1] - q.L * y; _r[2] = q.p[2] + Math.sin(an) * R; return _r; }
    const uu = q.modo === 'suga' ? 1 - u : u, d = q.L * uu, n = q.n, h = Math.hypot(n[0], n[2]); let tx = 1, tz = 0, bx = 0, by = 1, bz = 0; if (h > 0.05) { tx = n[2] / h; tz = -n[0] / h; bx = -n[1] * n[0] / h; by = h; bz = -n[1] * n[2] / h; } else { by = 0; bz = 1; }
    if (h > 0.05 && Math.abs(n[0]) > Math.abs(n[2])) { /* boca virada para o lado: a largura maior fica no eixo z */ const c0 = Math.max(Math.abs(e0), 0) * Math.sign(e0); const f = q.modo === 'suga' ? 1 + uu * 0.8 : 1 + uu * q.abre * 2; _r[0] = q.p[0] + n[0] * d + bx * c0 * f; _r[1] = q.p[1] + n[1] * d + by * c0 * f - q.g * uu * uu * q.L * 0.6; _r[2] = q.p[2] + n[2] * d + e1 * f; return _r; }
    const f = q.modo === 'suga' ? 1 + uu * 0.8 : 1 + uu * q.abre * 2, sp = q.abre * uu * q.L * 0.35 * (rnd(s + 7) * 2 - 1); _r[0] = q.p[0] + n[0] * d + tx * (e0 * f + sp) + bx * e1 * f; _r[1] = q.p[1] + n[1] * d + by * e1 * f - q.g * uu * uu * q.L * 0.6; _r[2] = q.p[2] + n[2] * d + tz * (e0 * f + sp) + bz * e1 * f; return _r;
  }
  function desenharAr(eng, dt) {
    const T = eng.THREE; tF += dt; if (tF - tFl > 0.4 || tFl > tF) { tFl = tF; escolher(); } if (!G.r) { if (!FL.length) return; G.r = criarRastros(T); eng.scene.add(G.r.x); } const R = G.r; let n = 0; const p = R.p.array, a = R.a.array, c = R.c.array, C = R.cor || (R.cor = new T.Color()), v = R.v || (R.v = new T.Vector3());
    FL.forEach((q) => {
      C.setHex(corF(q.cor), T.LinearSRGBColorSpace);   /* o shader escreve direto na tela: sem converter a cor */ const o = q.o, an = +o.angulo || 0, ca = Math.cos(an), sa = Math.sin(an), y0 = baseY(o), N = Math.min(NP, q.n0 || NP), per = q.L / q.v, tam = (q.tam || 0.03) * (0.8 + 0.4 * P.forca); let mat = null;
      if (q.mat && q.mat.parent) { q.mat.parent.updateWorldMatrix(true, false); mat = q.mat.parent.matrixWorld; }
      for (let i = 0; i < N; i++) { const f0 = tF / per * (0.8 + 0.4 * rnd(i + q.sem)) + rnd(i * 1.7 + q.sem), vol = Math.floor(f0), u = f0 - vol, s = i * 5.13 + q.sem + (vol % 97) * 11.7;
        for (let k = 0; k < RA; k++) { const uk = u - k * 0.022 * Math.min(1.6, 1 / Math.max(0.5, q.L)); if (uk < 0) break; const L = trilha(q, s, uk); let x, y, z;
          if (mat) { /* a hélice pode estar girando a cabeça de lado a lado: vale a posição real dela */ const hp = q.mat.position; v.set(L[0] - q.p[0] + hp.x, L[1] - q.p[1] + hp.y, L[2] - q.p[2] + hp.z).applyMatrix4(mat); x = v.x; y = v.y; z = v.z; } else { x = o.x + L[0] * ca - L[2] * sa; y = y0 + L[1]; z = o.y + L[0] * sa + L[2] * ca; }
          p[n * 3] = x; p[n * 3 + 1] = y; p[n * 3 + 2] = z; a[n * 2] = Math.min(1, uk * 8) * Math.pow(1 - uk, 0.7) * (1 - k / RA) * 0.75 * P.forca; a[n * 2 + 1] = tam * (1 - k * 0.15); c[n * 3] = C.r; c[n * 3 + 1] = C.g; c[n * 3 + 2] = C.b; n++; } } });
    R.x.visible = n > 0; R.g.setDrawRange(0, n); R.p.needsUpdate = R.a.needsUpdate = R.c.needsUpdate = true; const cv = eng.renderer && eng.renderer.domElement, c3 = eng.camera3; R.m.uniforms.uPx.value = ((cv && cv.height) || 700) / (2 * Math.tan((c3 ? c3.fov : 60) * Math.PI / 360));
  }

  /* ═════════════ camada na tela: legendas, setas, borda de alarme ═════════════ */
  let U = null, tU = 0;
  function css() {
    if (document.getElementById('ac376-css')) return; const s = document.createElement('style'); s.id = 'ac376-css';
    s.textContent = '.ac376{position:absolute;inset:0;pointer-events:none;z-index:40;overflow:hidden;font-family:system-ui,Arial,sans-serif}.ac376-leg{position:absolute;left:50px;bottom:max(86px,14%);display:flex;flex-direction:column;gap:4px;max-width:min(360px,62vw);font-size:calc(14px*var(--l,1))}'
      + '.ac376-leg>div{display:flex;align-items:center;gap:.5em;background:rgba(8,12,18,.82);color:#fff;border-left:4px solid var(--c);border-radius:6px;padding:.28em .6em;line-height:1.25;width:max-content;max-width:100%;box-sizing:border-box}.ac376-leg b{font-weight:600;overflow:hidden;text-overflow:ellipsis}.ac376-leg i{font-style:normal;opacity:.85;white-space:nowrap;font-size:.86em}'
      + '.ac376-dir{display:inline-block;flex:none;width:1.1em;height:1.1em;color:var(--c)}.ac376-seta{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;color:var(--c);filter:drop-shadow(0 0 2px #000)}.ac376-seta span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:14px}'
      + '.ac376-borda{position:absolute;inset:0;box-shadow:inset 0 0 0 5px var(--a,#ff5a4a),inset 0 0 60px var(--a,#ff5a4a);opacity:0}.ac376-borda.on{animation:ac376a 2.4s ease-in-out infinite}@keyframes ac376a{0%,100%{opacity:.12}50%{opacity:.42}}@media (max-width:640px){.ac376-leg{bottom:215px;font-size:calc(12.5px*var(--l,1))}.ac376-leg>div:nth-child(n+4){display:none}}@media (prefers-reduced-motion:reduce){.ac376-borda.on{animation:none;opacity:.45}}'
      + '.ac376-p label{display:flex;gap:8px;align-items:flex-start;margin:7px 0;font-size:13.5px;line-height:1.35}.ac376-p label input+span{white-space:normal!important}.ac376-p label input[type=checkbox]{margin-top:2px;flex:none}.ac376-p small{display:block;opacity:.72;font-size:12px}.ac376-p .fora{opacity:.45}.ac376-p h5{margin:12px 0 4px;font-size:13px}.ac376-p select{width:auto;max-width:100%;flex:1}.ac376-p label>span:first-child{white-space:nowrap}.ac376-amostra{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;margin-top:4px}.ac376-amostra span{display:flex;gap:5px;align-items:center}.ac376-amostra svg{width:34px;height:22px}';
    document.head.appendChild(s);
  }
  const SETA = (g) => '<svg viewBox="0 0 24 24" style="width:100%;height:100%;transform:rotate(' + g + 'deg)"><path d="M12 2 20 20 12 15.5 4 20Z" fill="currentColor" stroke="#0008" stroke-width="1"/></svg>', hex = (n) => '#' + n.toString(16).padStart(6, '0'), corC = (k) => catDe(k)[P.cores === 'dalton' ? 4 : 3];
  function telaDe() { if (U && U.el.isConnected) return U; const eng = V3() && V3()._engine, cv = eng && eng.renderer && eng.renderer.domElement, pai = cv && (cv.closest('.view3d-wrap') || cv.parentNode); if (!pai) return null; css(); const el = document.createElement('div'); el.className = 'ac376'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="ac376-borda"></div><div class="ac376-setas"></div><div class="ac376-leg"></div>'; pai.appendChild(el); U = { el, borda: el.children[0], setas: el.children[1], leg: el.children[2], sig: '', sg2: '' }; return U; }
  function desenharTela(lista, eng) {
    const u = telaDe(); if (!u) return; const T = eng.THREE, c3 = eng.camera3, v = new T.Vector3(); c3.updateMatrixWorld(); const inv = new T.Matrix4().copy(c3.matrixWorld).invert(), grupos = new Map();
    lista.forEach((e) => { if (e.pos) { v.set(e.x, e.y, e.z).applyMatrix4(inv); e.ang = Math.atan2(v.x, -v.z) * 180 / Math.PI; const q = v.clone().applyMatrix4(c3.projectionMatrix); e.fora = v.z > -0.05 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1; e.cx = v.x; e.cy = v.y; e.cz = v.z; } const g = grupos.get(e.txt); if (!g) grupos.set(e.txt, { e, n: 1 }); else { g.n++; if (e.d < g.e.d) g.e = e; } });
    const gs = [...grupos.values()].sort((a, b) => (b.e.cat === 'alarmes') - (a.e.cat === 'alarmes') || a.e.cont - b.e.cont || a.e.d - b.e.d), leg = P.legendas ? gs.slice(0, 5) : [];
    const h = leg.map(({ e, n }) => '<div style="--c:' + hex(corC(e.cat)) + '"><span>' + catDe(e.cat)[0] + '</span>' + (e.pos && e.d > 0.7 ? '<span class="ac376-dir">' + SETA(Math.round(e.ang / 15) * 15) + '</span>' : '') + '<b>' + esc(e.txt) + (n > 1 ? ' ×' + n : '') + '</b>' + (e.pos ? '<i>' + (e.d < 10 ? e.d.toFixed(1).replace('.', ',') : Math.round(e.d)) + ' m</i>' : '') + '</div>').join('');
    if (h !== u.sig) { u.sig = h; u.leg.innerHTML = h; } u.el.style.setProperty('--l', P.letra);
    const w = u.el.clientWidth, H = u.el.clientHeight, st = P.setas ? gs.filter((g) => g.e.fora).slice(0, 4) : [], h2 = st.map(({ e }) => { const a = Math.atan2(e.cx, e.cz < 0 ? e.cy : e.cy * 0.3 - Math.abs(e.cz)), sx = Math.sin(a), sy = -Math.cos(a), k = Math.min((w / 2 - 34) / Math.max(1e-3, Math.abs(sx)), (H / 2 - (sy > 0 ? 120 : 40)) / Math.max(1e-3, Math.abs(sy))); return '<div class="ac376-seta" style="--c:' + hex(corC(e.cat)) + ';left:' + Math.round(w / 2 + sx * k) + 'px;top:' + Math.round(H / 2 + sy * k) + 'px">' + SETA(Math.round(a * 180 / Math.PI)) + '</div>'; }).join('');
    if (h2 !== u.sg2) { u.sg2 = h2; u.setas.innerHTML = h2; } const al = P.alarme && lista.some((e) => e.cat === 'alarmes' && (e.cont || agora() - e.t0 < 2500)); u.borda.classList.toggle('on', !!al); u.el.style.setProperty('--a', hex(corC('alarmes')));
  }

  /* ═════════════ ler a mira em voz alta ═════════════ */
  let mir = { k: '', t: 0, dito: '' };
  function lerMira(view) {
    if (!P.ler || !window.speechSynthesis) return; const I = window.Interacao; let r = null; try { r = I && I.resolver(view); } catch (e) { r = null; } const o = r && r.m && r.m.obj, k = o ? o.id + '|' + r.rotulo : ''; if (k !== mir.k) { mir.k = k; mir.t = agora(); return; }
    if (k && k !== mir.dito && agora() - mir.t > 700) { mir.dito = k; try { speechSynthesis.cancel(); const f = new SpeechSynthesisUtterance(nomeDe(o) + '. ' + String(r.rotulo || '').replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}\s.,:()%°-]/gu, '')); f.lang = 'pt-BR'; speechSynthesis.speak(f); } catch (e) { /* sem voz */ } } if (!k) mir.dito = '';
  }

  /* ═════════════ por quadro ═════════════ */
  let tG = 0, engA = null;
  function soltar() { if (G) { [G.o, G.r].forEach((x) => { if (x) { if (x.x.parent) x.x.parent.remove(x.x); x.g.dispose(); x.m.dispose(); } }); G = null; } if (U) { U.el.remove(); U = null; } FL = []; }
  function quadro(dt, view, eng) {
    if (!P.on) { if (G || U) soltar(); return; } if (!eng || !eng.scene || !eng.camera3 || !view) return; if (engA !== eng || (G && G.o && G.o.x.parent !== eng.scene)) { soltar(); engA = eng; } if (!G) G = {}; const T = eng.THREE, t = agora(); dt = Math.min(0.1, dt || 0.016);
    if (t - tG > 250) { tG = t; lerGerenciador(); lerMira(view); } const L = [];
    S.forEach((e, k) => { const idade = t - (e.cont ? e.t : e.t0); if (idade > (e.cont ? 600 : Math.max(2600, e.vida))) { S.delete(k); return; } e.d = dist(e); if (e.d <= e.alc) L.push(e); });
    if (P.ondas) {
      if (!G.o) { G.o = criarOndas(T); eng.scene.add(G.o.x); } const R = G.o; let n = 0; R.m.depthTest = !P.atraves; L.filter((e) => e.pos && (e.cont || t - e.t0 < e.vida)).sort((a, b) => a.d - b.d).slice(0, NO).forEach((e) => {
        const q = catDe(e.cat), f = e.cont ? (t * 0.00055 + e.id * 0.37) % 1 : (t - e.t0) / 900 % 1, al = (e.cont ? 0.62 * Math.min(1, (t - e.t0) / 400) : Math.min(1, (e.vida - (t - e.t0)) / 500)) * cl(1.25 - e.d / e.alc, 0.25, 1) * cl(0.45 + 0.55 * e.f, 0.4, 1) * (0.55 + 0.45 * P.forca), tam = cl(0.075 * e.d, 0.1, 1.6) * (0.75 + 0.3 * e.f) * (0.8 + 0.2 * P.forca);
        R.p.setXYZ(n, e.x, e.y + tam * 0.8, e.z); R.a.setXYZW(n, tam, f, al, q[2]); R.cor.setHex(corC(e.cat), T.LinearSRGBColorSpace); R.c.setXYZ(n, R.cor.r, R.cor.g, R.cor.b); n++; });
      R.g.instanceCount = n; R.x.visible = n > 0; R.p.needsUpdate = R.a.needsUpdate = R.c.needsUpdate = true;
    } else if (G.o) G.o.x.visible = false;
    if (P.ar || P.calor) desenharAr(eng, dt); else if (G.r) G.r.x.visible = false;
    if (t - tU > 120) { tU = t; if (P.legendas || P.setas || P.alarme) desenharTela(L, eng); else if (U) { U.el.remove(); U = null; } }
  }
  (function vai(n) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (n < 200) setTimeout(() => vai(n + 1), 300); return; } if (!vai.ok) { vai.ok = true; E.porQuadro.push(quadro); } })(0);

  /* ═════════════ preferências e painel ═════════════ */
  function definir(p) { Object.assign(P, p); try { localStorage.setItem(CH, JSON.stringify(P)); } catch (e) { /* só nesta sessão */ } ouvirInicios(P.on); if (!P.on) { S.clear(); soltar(); if (window.speechSynthesis && P.ler) try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } const A = AM(); if (A && !A.prefs.ativo) A._pausarTudo(); } const b = document.getElementById('v3d-acess'); if (b) b.classList.toggle('active', P.on); }
  const arcos = (f, c) => { let s = ''; [6, 10, 14].forEach((r) => [0, Math.PI].forEach((b) => { let d = ''; for (let i = 0; i <= 12; i++) { const a = b - 0.7 + i * 1.4 / 12, q = f === 1 ? r + (i % 3 === 1 ? 1.4 : -0.4) : r; d += (i ? 'L' : 'M') + (17 + Math.cos(a) * q).toFixed(1) + ' ' + (11 + Math.sin(a) * q).toFixed(1); } s += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.8"' + (f === 2 ? ' stroke-dasharray="3 2.4"' : '') + '/>'; })); return '<svg viewBox="0 0 34 22" aria-hidden="true">' + s + '</svg>'; };
  function painel() {
    if (!window.InfraUI) return; css(); const j = InfraUI.painel('ac376-painel', '♿ Acessibilidade do Ver em 3D', { largura: 400 }), c = j.corpo;
    const chk = (k, r, d, dep) => '<label class="' + (dep ? '' : 'fora') + '"><input type="checkbox" data-k="' + k + '"' + (P[k] ? ' checked' : '') + (dep ? '' : ' disabled') + '><span>' + r + '<small>' + d + '</small></span></label>', op = (l, v) => l.map((x) => '<option value="' + x[0] + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + x[1] + '</option>').join('');
    const on = P.on, vib = 'vibrate' in navigator && matchMedia('(pointer:coarse)').matches, voz = !!window.speechSynthesis;
    c.innerHTML = '<div class="ac376-p"><label><input type="checkbox" data-k="on"' + (on ? ' checked' : '') + '><span><b>Modo acessibilidade</b><small>Mostra na cena o que normalmente só se ouve ou se sente. Funciona também com o som do app desligado.</small></span></label>'
      + '<h5>Sons</h5>' + chk('ondas', 'Ondas sonoras nos objetos', 'Arcos pequenos em cima de quem fez som.', on) + chk('atraves', 'Ver as ondas através das paredes', 'Para achar um som que está em outro cômodo.', on && P.ondas) + chk('legendas', 'Legendas de som', 'O que soou, para que lado e a que distância.', on) + chk('setas', 'Setas na borda da tela', 'Apontam para o som que está fora da vista.', on) + chk('alarme', 'Alarme visual', 'A borda da tela acende devagar enquanto um alarme toca.', on)
      + '<div class="ac376-amostra">' + [[0, 'efeitos', 'som comum'], [1, 'alarmes', 'alarme ou estrondo'], [2, 'bichos', 'bicho ou pessoa']].map((x) => '<span>' + arcos(x[0], hex(corC(x[1]))) + x[2] + '</span>').join('') + '</div>'
      + '<h5>Ar e calor</h5>' + chk('ar', 'Fluxo de ar', 'Rastros nos ventiladores, ar-condicionado, exaustores, chillers e gabinetes ligados. Azul: frio. Laranja: quente. Claro: temperatura do ambiente.', on) + chk('calor', 'Calor que sobe', 'Velas acesas e bocas do fogão.', on)
      + '<h5>Aparência</h5><label class="' + (on ? '' : 'fora') + '"><span>Cores</span><select data-k="cores"' + (on ? '' : ' disabled') + '>' + op([['normal', 'Padrão'], ['dalton', 'Seguras para daltonismo']], P.cores) + '</select></label><label class="' + (on ? '' : 'fora') + '"><span>Destaque</span><select data-k="forca"' + (on ? '' : ' disabled') + '>' + op([[0.5, 'Discreto'], [1, 'Normal'], [1.7, 'Forte']], P.forca) + '</select></label><label class="' + (on && P.legendas ? '' : 'fora') + '"><span>Letra das legendas</span><select data-k="letra"' + (on && P.legendas ? '' : ' disabled') + '>' + op([[1, 'Normal'], [1.3, 'Grande'], [1.7, 'Muito grande']], P.letra) + '</select></label>'
      + '<h5>Outros sentidos</h5>' + chk('ler', 'Ler em voz alta o que está na mira', voz ? 'Diz o nome do objeto e o que a tecla E faz.' : 'Este navegador não tem leitura em voz alta.', on && voz) + chk('vibrar', 'Vibrar a cada som novo', vib ? 'No celular ou tablet com motor de vibração.' : 'Só em celular ou tablet com motor de vibração.', on && vib) + '</div>';
    c.querySelectorAll('[data-k]').forEach((i) => { i.onchange = () => { const v = i.type === 'checkbox' ? i.checked : isNaN(+i.value) ? i.value : +i.value; definir({ [i.dataset.k]: v }); const y = c.scrollTop; painel(); c.scrollTop = y; }; });
  }
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-acess, #mc-acess-painel'); if (b) { e.stopPropagation(); painel(); } }, true);
  if (P.on) ouvirInicios(true);
  window.Acess376 = { som, cont, marcar, definir, painel, prefs: P, get on() { return P.on; }, TIPOS, CAT, ativos: S, get fluxos() { return FL; } };
})();
