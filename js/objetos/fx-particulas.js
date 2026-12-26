/* =====================================================================================================================
 * js/objetos/fx-particulas.js — [281ª rodada, 23/10/2026] SISTEMA DE PARTÍCULAS (THREE.Points) + ÁGUA DE VERDADE NOS ASPERSORES
 *
 *  • window.ParticleEmitter (classe) — um "pool" fixo de partículas num único THREE.Points (1 chamada de desenho por emissor), com
 *    criação, atualização e RECICLAGEM em memória (nada é alocado por quadro):
 *      new ParticleEmitter(THREE, { max, gravidade, arrasto, tam, corA, corB, vida, aditivo, nome })
 *      .emitir(n, pos{x,y,z}, vel{x,y,z}, espalhamento, opc) — nasce na posição com velocidade inicial (+ ruído);
 *      .update(dt) — integra (gravidade suave, arrasto do ar, chão opcional), envelhece e faz o FADE-OUT (opacidade por partícula);
 *      .escalaTempo — multiplicador global (Fabricação Rápida: a vida corre na mesma velocidade dos braços/fresa).
 *    Shader próprio: tamanho em metros (atenuado pela distância), disco suave, alfa por partícula.
 *    Usos: poeira da fresadora (fenolite marrom-amarelada / fibra verde-clara), fumaça do fluxo de solda (sobe devagar, expande, some),
 *    jatos d'água dos aspersores (gotas com gravidade real que caem no chão), respingos.
 *  • ÁGUA DOS ASPERSORES — pedido: "os aspersores devem esguichar água de verdade, estando ligadas ao encanamento de água":
 *      – o aspersor só esguicha com ÁGUA CHEGANDO: ligado a uma TORNEIRA DE JARDIM aberta (mangueira automática até 30 m — a mangueira
 *        aparece no 3D, deitada no chão, da torneira até o aspersor) ou, no pop-up, à REDE ENTERRADA (sempre com pressão). Painel:
 *        "Alimentação" = automática (torneira mais próxima) / rede enterrada / torneira escolhida.
 *      – as gotas saem dos BICOS (posição e direção reais do bico no mundo, seguindo o giro do rotativo e a oscilação da barra),
 *        com velocidade calculada para o alcance do modelo (v = √(g·R/sen2θ)), caem com gravidade e respingam no chão;
 *      – o gramado/piso embaixo fica MOLHADO (mancha escura que cresce enquanto rega e seca devagar depois).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';

  /* ─────────────────────────── ParticleEmitter ─────────────────────────── */
  const VS = 'attribute float aAlfa; attribute float aTam; attribute vec3 aCor; varying float vAlfa; varying vec3 vCor; uniform float uPx;\n'
    + 'void main(){ vAlfa = aAlfa; vCor = aCor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(aTam * uPx / max(0.05, -mv.z), 1.0, 28.0); gl_Position = projectionMatrix * mv; }';
  const FS = 'varying float vAlfa; varying vec3 vCor; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; float a = vAlfa * smoothstep(0.25, 0.08, r); gl_FragColor = vec4(vCor, a); }';
  class ParticleEmitter {
    constructor(T, o) {
      o = o || {}; this.T = T; this.max = o.max || 2000; this.g = o.gravidade == null ? -9.81 : o.gravidade; this.arrasto = o.arrasto == null ? 0.2 : o.arrasto;
      this.vida = o.vida || 1.5; this.tam = o.tam || 0.01; this.cresce = o.cresce || 0; this.chao = o.chao == null ? null : o.chao; this.alfa0 = o.alfa == null ? 0.85 : o.alfa;
      this.corA = new T.Color(o.corA == null ? 0xffffff : o.corA); this.corB = new T.Color(o.corB == null ? (o.corA == null ? 0xffffff : o.corA) : o.corB);
      this.escalaTempo = 1; this.vivos = 0; this.aoTocarChao = o.aoTocarChao || null; this.nome = o.nome || 'particulas';
      const n = this.max; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.idade = new Float32Array(n); this.vidaP = new Float32Array(n); this.tam0 = new Float32Array(n);
      this.alfa = new Float32Array(n); this.tamA = new Float32Array(n); this.cor = new Float32Array(n * 3); this.livre = []; for (let i = n - 1; i >= 0; i--) { this.livre.push(i); this.idade[i] = -1; this.p[i * 3 + 1] = -1e5; }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(this.p, 3)); geo.setAttribute('aAlfa', new T.BufferAttribute(this.alfa, 1)); geo.setAttribute('aTam', new T.BufferAttribute(this.tamA, 1)); geo.setAttribute('aCor', new T.BufferAttribute(this.cor, 3));
      ['position', 'aAlfa', 'aTam', 'aCor'].forEach((k) => geo.attributes[k].setUsage && geo.attributes[k].setUsage(T.DynamicDrawUsage));
      geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
      this.mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uPx: { value: 600 } }, transparent: true, depthWrite: false, blending: o.aditivo ? T.AdditiveBlending : T.NormalBlending });
      this.pontos = new T.Points(geo, this.mat); this.pontos.frustumCulled = false; this.pontos.renderOrder = 5; this.pontos.userData = { semPick: true, fx281: true, naoSalvar: true }; this.pontos.name = this.nome;
    }
    /** nasce n partículas em pos com velocidade vel (+ espalhamento aleatório em m/s); opc: { vida, tam, cor } */
    emitir(n, pos, vel, esp, opc) {
      opc = opc || {}; esp = esp || 0;
      for (let k = 0; k < n; k++) {
        const i = this.livre.length ? this.livre.pop() : this._maisVelha(); const j = i * 3, mix = Math.random();
        this.p[j] = pos.x + (opc.jit || 0) * (Math.random() - 0.5); this.p[j + 1] = pos.y + (opc.jit || 0) * (Math.random() - 0.5); this.p[j + 2] = pos.z + (opc.jit || 0) * (Math.random() - 0.5);
        this.v[j] = vel.x + (Math.random() - 0.5) * 2 * esp; this.v[j + 1] = vel.y + (Math.random() - 0.5) * 2 * esp; this.v[j + 2] = vel.z + (Math.random() - 0.5) * 2 * esp;
        this.idade[i] = 0; this.vidaP[i] = (opc.vida || this.vida) * (0.75 + Math.random() * 0.5); this.tam0[i] = (opc.tam || this.tam) * (0.7 + Math.random() * 0.6);
        const ca = opc.cor ? opc.cor : this.corA, cb = opc.cor ? opc.cor : this.corB;
        this.cor[j] = ca.r + (cb.r - ca.r) * mix; this.cor[j + 1] = ca.g + (cb.g - ca.g) * mix; this.cor[j + 2] = ca.b + (cb.b - ca.b) * mix;
        this.vivos++;
      }
    }
    _maisVelha() { let m = 0, im = 0; for (let i = 0; i < this.max; i++) { const r = this.idade[i] / (this.vidaP[i] || 1); if (r > m) { m = r; im = i; } } this.vivos--; return im; }
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt || 0)) * this.escalaTempo; if (!this.vivos) { return; }
      const g = this.g, arr = Math.max(0, 1 - this.arrasto * dt), chao = this.chao;
      for (let i = 0; i < this.max; i++) {
        if (this.idade[i] < 0) continue; const j = i * 3;
        this.idade[i] += dt; const t = this.idade[i] / this.vidaP[i];
        if (t >= 1) { this.idade[i] = -1; this.alfa[i] = 0; this.p[j + 1] = -1e5; this.livre.push(i); this.vivos--; continue; }
        this.v[j + 1] += g * dt; this.v[j] *= arr; this.v[j + 1] *= arr; this.v[j + 2] *= arr;
        this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
        if (chao != null) { const yc = typeof chao === 'function' ? chao(this.p[j], this.p[j + 2]) : chao; if (this.p[j + 1] < yc) { this.p[j + 1] = yc + 0.002; if (this.aoTocarChao) this.aoTocarChao(this.p[j], yc, this.p[j + 2], i); if (this.v[j + 1] < -0.6) { this.v[j + 1] *= -0.15; this.v[j] *= 0.3; this.v[j + 2] *= 0.3; this.idade[i] = Math.max(this.idade[i], this.vidaP[i] * 0.82); } else { this.v[j + 1] = 0; this.v[j] *= 0.5; this.v[j + 2] *= 0.5; } } }
        this.alfa[i] = this.alfa0 * (t < 0.08 ? t / 0.08 : 1 - Math.pow((t - 0.08) / 0.92, 1.6));
        this.tamA[i] = this.tam0[i] * (1 + this.cresce * t);
      }
      const at = this.pontos.geometry.attributes; at.position.needsUpdate = true; at.aAlfa.needsUpdate = true; at.aTam.needsUpdate = true; at.aCor.needsUpdate = true;
    }
    /** px por metro a 1 m (ajusta ao tamanho do canvas e ao FOV) */
    ajustarTela(alturaPx, fovGraus) { this.mat.uniforms.uPx.value = (alturaPx || 700) / (2 * Math.tan(((fovGraus || 60) * Math.PI / 180) / 2)); }
    limpar() { for (let i = 0; i < this.max; i++) { if (this.idade[i] >= 0) { this.idade[i] = -1; this.alfa[i] = 0; this.p[i * 3 + 1] = -1e5; this.livre.push(i); } } this.vivos = 0; }
    descartar() { try { if (this.pontos.parent) this.pontos.parent.remove(this.pontos); this.pontos.geometry.dispose(); this.mat.dispose(); } catch (e) { /* ignora */ } }
  }
  window.ParticleEmitter = ParticleEmitter;

  /* ─────────────────────────── água dos aspersores ─────────────────────────── */
  const AG = { emis: null, eng: null, lista: [], t: 0, mang: new Map(), molhado: new Map(), acum: 0 };
  const ALCANCE = { rotativo: 5.5, oscilante: 6.5, popup: 4.0 };
  const alturaObj = (view, o) => (+o.elevacao || 0) + (o.piso || 0) * ((view && view._map && view._map.alturaPiso) || 2.8);
  /** de onde vem a água: { ok, fonte (obj torneira | null), modo } */
  function fonteDe(view, o) {
    const m = (view && view._map) || {}, objs = m.objects || [], modo = o.alimentacao281 || (o.modelo === 'popup' ? 'rede' : 'auto');
    if (modo === 'rede') return { ok: true, fonte: null, modo };
    let best = null, dmin = 30;
    objs.forEach((t) => { if (t.tipo !== 'torneira-jardim') return; if (modo !== 'auto' && t.id !== modo) return; const d = Math.hypot((t.x || 0) - (o.x || 0), (t.y || 0) - (o.y || 0)); if (d <= dmin) { dmin = d; best = t; } });
    if (!best) return { ok: false, fonte: null, modo, motivo: 'sem torneira de jardim a até 30 m' };
    return { ok: !!best.ligado, fonte: best, modo, motivo: best.ligado ? '' : 'torneira fechada' };
  }
  function grupoDoObj(eng, id) { let g = null; eng._group.traverse((m) => { if (!g && m.userData && m.userData.objRef && m.userData.objRef.id === id) g = m; }); return g; }
  function garantirEmissor(eng) {
    const T = eng.THREE; if (AG.emis && AG.eng === eng && AG.emis.pontos.parent) return AG.emis;
    if (AG.emis) AG.emis.descartar();
    AG.emis = new ParticleEmitter(T, { max: 5000, gravidade: -9.81, arrasto: 0.35, tam: 0.018, corA: 0xd8f0ff, corB: 0x9fd4f5, vida: 2.2, alfa: 0.75, nome: 'agua-aspersores-281', chao: null });
    AG.eng = eng; (eng.scene || eng._group).add(AG.emis.pontos); return AG.emis;
  }
  /** mangueira deitada no chão (torneira → aspersor), em coordenadas do mundo; refeita quando um dos dois se move */
  function mangueira(eng, view, o, f) {
    const T = eng.THREE, chave = o.id, k = f.fonte ? [f.fonte.x, f.fonte.y, o.x, o.y].map((v) => (+v || 0).toFixed(2)).join(',') : '';
    const atual = AG.mang.get(chave);
    if (!f.fonte) { if (atual) { atual.mesh.parent && atual.mesh.parent.remove(atual.mesh); atual.mesh.geometry.dispose(); AG.mang.delete(chave); } return; }
    if (atual && atual.k === k && atual.mesh.parent) return;
    if (atual) { atual.mesh.parent && atual.mesh.parent.remove(atual.mesh); atual.mesh.geometry.dispose(); }
    const y0 = alturaObj(view, f.fonte), y1 = alturaObj(view, o), ax = +f.fonte.x || 0, az = +f.fonte.y || 0, bx = +o.x || 0, bz = +o.y || 0, L = Math.hypot(bx - ax, bz - az);
    const pts = [new T.Vector3(ax, y0 + 0.02, az + 0.05), new T.Vector3(ax, y0 + 0.012, az + 0.12)];
    const n = Math.max(3, Math.round(L / 0.8)); for (let i = 1; i < n; i++) { const t = i / n, nx = -(bz - az) / (L || 1), nz = (bx - ax) / (L || 1), ond = Math.sin(t * Math.PI * 3 + (o.x || 0)) * Math.min(0.5, L * 0.05); pts.push(new T.Vector3(ax + (bx - ax) * t + nx * ond, y0 + (y1 - y0) * t + 0.01, az + 0.12 + (bz - az - 0.12) * t + nz * ond)); }
    pts.push(new T.Vector3(bx + 0.08, y1 + 0.02, bz));
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.max(12, n * 6), 0.009, 6, false);
    const mat = AG.matMang || (AG.matMang = new T.MeshStandardMaterial({ color: 0x2e8b3e, roughness: 0.45 }));
    const mesh = new T.Mesh(geo, mat); mesh.userData = { semPick: true, fx281: true, naoSalvar: true }; mesh.castShadow = true; (eng.scene || eng._group).add(mesh);
    AG.mang.set(chave, { k, mesh });
  }
  /** mancha de chão molhado (cresce regando, seca devagar) */
  function molhar(eng, view, o, regando, dt) {
    const T = eng.THREE; let w = AG.molhado.get(o.id);
    if (!w) { if (!regando) return; const R = ALCANCE[o.modelo] || 5; const mat = new T.MeshBasicMaterial({ color: 0x0a1a10, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const geo = o.modelo === 'oscilante' ? new T.PlaneGeometry(R * 1.6, R * 1.9) : new T.CircleGeometry(R, 40); const mesh = new T.Mesh(geo, mat); mesh.rotation.x = -Math.PI / 2; mesh.userData = { semPick: true, fx281: true, naoSalvar: true }; (eng.scene || eng._group).add(mesh); w = { mesh, nivel: 0 }; AG.molhado.set(o.id, w); }
    w.mesh.position.set(+o.x || 0, alturaObj(view, o) + 0.004, +o.y || 0); if (o.modelo === 'oscilante') w.mesh.rotation.z = -(+o.angulo || 0) * Math.PI / 180;
    w.nivel = Math.max(0, Math.min(1, w.nivel + (regando ? dt / 40 : -dt / 240))); w.mesh.material.opacity = w.nivel * 0.28; w.mesh.visible = w.nivel > 0.01;
  }
  const _v = {};
  function quadro(dt, view, eng) {
    eng = eng || (view && view._engine); if (!eng || !eng._group || !eng.THREE || !view || !view._map) return;
    const T = eng.THREE, agora = performance.now(); dt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    if (agora - AG.t > 800) {   /* lista dos aspersores (os grupos e os bicos) — barato: só a cada 0,8 s */
      AG.t = agora; const l = []; const vistos = new Set();
      if (!(window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, 'aspersor'))) eng._group.traverse((m) => { const ob = m.userData && m.userData.objRef; if (ob && ob.tipo === 'aspersor' && !vistos.has(ob.id)) { vistos.add(ob.id); const bicos = []; m.traverse((q) => { if (q.userData && q.userData.bico281) bicos.push(q); }); l.push({ o: ob, g: m, bicos }); } });
      AG.lista = l;
      const ids = new Set(l.map((x) => x.o.id));
      AG.mang.forEach((v, id) => { if (!ids.has(id)) { v.mesh.parent && v.mesh.parent.remove(v.mesh); v.mesh.geometry.dispose(); AG.mang.delete(id); } });
      l.forEach((a) => { a.f = fonteDe(view, a.o); try { mangueira(eng, view, a.o, a.f); } catch (e) { /* ignora */ } });
    }
    if (!AG.lista.length && !(AG.emis && AG.emis.vivos)) return;
    const E = garantirEmissor(eng); try { const c = eng.renderer && eng.renderer.domElement; E.ajustarTela(c ? c.clientHeight : 700, eng.camera3 ? eng.camera3.fov : 60); } catch (e) { /* ignora */ }
    const cfg = eng._config || {}; const qual = cfg.simulados3D === false ? 0 : 1;
    const wp = _v.wp || (_v.wp = new T.Vector3()), wd = _v.wd || (_v.wd = new T.Vector3()), q = _v.q || (_v.q = new T.Quaternion());
    AG.lista.forEach((a) => {
      const A8 = window.Agua378, reg = qual && a.o.ligado && a.f && a.f.ok && !(A8 && A8.temAgua && !A8.temAgua(a.o, 'fria')); /* [378ª] sem água no cano o aspersor para */ molhar(eng, view, a.o, reg, dt);
      if (!reg) return; E.chao = alturaObj(view, a.o) + 0.003;
      const R = ALCANCE[a.o.modelo] || 5, ang = 0.62, v = Math.sqrt(9.81 * R / Math.sin(2 * ang)) * 0.86;
      a.bicos.forEach((b) => {
        b.getWorldPosition(wp); b.getWorldQuaternion(q); wd.set(1, 0, 0).applyQuaternion(q); wd.y = 0; if (wd.lengthSq() < 1e-6) wd.set(1, 0, 0); wd.normalize();
        const bd = b.userData.bico281, el = bd.elev != null ? bd.elev : ang, vv = v * (bd.forca || 1), n = Math.max(1, Math.round((bd.taxa || 160) * dt * (0.6 + Math.random() * 0.8)));
        if (bd.d3) { wd.set(1, 0, 0).applyQuaternion(q).normalize(); E.emitir(n, wp, { x: wd.x * vv, y: wd.y * vv, z: wd.z * vv }, 0.3 * (bd.abre || 1), { jit: 0.01 }); return; }
        E.emitir(n, wp, { x: wd.x * vv * Math.cos(el), y: vv * Math.sin(el), z: wd.z * vv * Math.cos(el) }, 0.35 * (bd.abre || 1), { jit: 0.01 });
      });
    });
    E.update(dt);
  }
  (function gancho() { const ETS = window.EnvironmentTimeSystem; if (!ETS || !ETS.porQuadro) { setTimeout(gancho, 400); return; } if (ETS._agua281) return; ETS._agua281 = true; ETS.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (e) { /* ignora */ } }); })();

  /* painel do aspersor: alimentação (encanamento) */
  (function painel() {
    const OD = window.ObjDet, d = OD && OD.REG && OD.REG.aspersor; if (!d) { setTimeout(painel, 500); return; } if (d._agua281) return; d._agua281 = true;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (o) => { const V = window.View3D, m = (V && V._map) || (window.MapView && MapView._map) || {}, tor = (m.objects || []).filter((t) => t.tipo === 'torneira-jardim'), modo = o.alimentacao281 || (o.modelo === 'popup' ? 'rede' : 'auto'), f = fonteDe({ _map: m }, o);
      return (h0 ? h0(o) || '' : '') + '<div class="map-panel-section"><div class="map-panel-section-title">💧 Encanamento (água)</div>'
        + '<label class="map-panel-field"><span>Alimentação</span><select id="asp-al"><option value="auto"' + (modo === 'auto' ? ' selected' : '') + '>Torneira de jardim mais próxima (mangueira até 30 m)</option><option value="rede"' + (modo === 'rede' ? ' selected' : '') + '>Rede enterrada (tubo de PVC, sempre com pressão)</option>'
        + tor.map((t) => '<option value="' + t.id + '"' + (modo === t.id ? ' selected' : '') + '>Torneira ' + (t.nome || t.id) + ' (' + Math.round(Math.hypot((t.x || 0) - (o.x || 0), (t.y || 0) - (o.y || 0)) * 10) / 10 + ' m)</option>').join('') + '</select></label>'
        + '<div style="font-size:11px;opacity:.8">' + (f.ok ? '✅ Água chegando' + (f.fonte ? ' pela mangueira (torneira aberta).' : ' pela rede enterrada.') : '⚠️ Sem água: ' + (f.motivo || '') + '. Abra a torneira (E) e ligue o aspersor.') + '</div></div>'; };
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const s = panel.querySelector('#asp-al'); if (s) s.addEventListener('change', () => salvar({ alimentacao281: s.value })); };
  })();
  window.AguaAspersores281 = { AG, fonteDe, quadro, ALCANCE };
})();
