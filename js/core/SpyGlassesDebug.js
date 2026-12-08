/* =====================================================================================================================
 * [212ª] SpyGlassesDebug — "ÓCULOS ESPIÃO" do Modo Debug (prompt 15, partes 2 e 3).
 *
 * Pedido (resumo do prompt 15): "Crie o método público toggleSpyGlassesDebug(isActive). Quando a flag isDebugMode for ativada [...]
 *   FASE 1: bloqueie os inputs globais por 0.8 segundos; interpolação rápida na câmera simulando um ajuste físico da cabeça; faça surgir das
 *           bordas da tela [...] um elemento DOM simulando o contorno de uma armação de óculos esportivo/espião;
 *   FASE 2: paredes, pisos lajotados e tetos translúcidos (opacity 0.2, transparent);
 *   FASE 3: glow emissivo piscante com cores neon por ramal (azul = água, verde = elétrica/busway, amarelo = rede RJ45/dados, roxo = dutos de
 *           HVAC) e rótulos de IPs, cômodos e disjuntores (CSS2DRenderer).
 *   DESATIVAR: tween de saída suave do óculos, opacidade restaurada na hora, brilho desligado, rótulos ocultos.
 *   PERSISTÊNCIA: o estado de visibilidade no IndexedDB."
 *
 * ENCADEAMENTO DOS TWEENS (window.TWEEN = js/lib/tweenengine.js, sintaxe da Tween.js):
 *   ligar:  [bloqueio 0,8 s] ─┬─ tweenCabeca1 (0,32 s: abaixa 0,09 rad e desce 4 cm) ──chain──▶ tweenCabeca2 (0,45 s: volta)
 *                             └─ tweenArmacao (0,62 s, Back.Out: translateY −110 % → 0) ──onComplete──▶ FASE 2 (raio-X) ──▶ FASE 3 (neon + rótulos)
 *   desligar: restaura materiais + some com os rótulos (instantâneo) ─▶ tweenSaida (0,45 s, Quadratic.In: 0 → −110 %) ──onComplete──▶ remove o DOM
 *
 * MATERIAIS: nunca mexemos no material original (vários objetos compartilham o mesmo — ver ObjDet.kit). Cada malha afetada recebe um CLONE
 * (cache por material de origem + modo) e guarda o original em userData._spyOrig; ao desligar, o original volta e os clones são descartados
 * (dispose). Malhas novas (cena refeita, elevador, peça nova) são pegas por uma varredura a cada 0,5 s enquanto o óculos está ligado.
 * RÓTULOS: camada DOM própria (mesma ideia do THREE.CSS2DRenderer — projeta Vector3 → pixels a cada quadro), limitada aos 60 mais próximos.
 * [243ª] Pedido: "Use um óculos 3D de verdade na animação. Depois da animação, nenhuma parte do óculos pode estar cobrindo a tela, só os
 *   destaques do debug. Nas 'configurações 3D', coloque uma opção de efeito visual para o debug depois da animação (transparência colorida
 *   verde/vermelha/outra cor, ou um efeito ao redor de toda a borda da tela)." → a armação SVG deu lugar a um MODELO 3D (aros extrudados, lentes
 *   translúcidas, ponte, dobradiças e hastes) desenhado num canvas WebGL transparente próprio, só durante a animação (~1,1 s): ele vem do alto,
 *   gira de frente para o rosto e encosta até as lentes passarem da borda da vista; então o canvas é descartado (dispose + perda de contexto).
 *   Depois ficam só os destaques (raio-X, neon, rótulos) e o efeito de tela configurável (MapConfig.debugEfeito 'borda' | 'tinta' | 'nenhum',
 *   debugEfeitoCor, debugEfeitoForca, debugLegenda).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const NEON = { agua: 0x00b7ff, eletrica: 0x39ff14, dados: 0xffe600, hvac: 0xb026ff };
  const NEON_CSS = { agua: '#00b7ff', eletrica: '#39ff14', dados: '#ffe600', hvac: '#c04dff' };
  const TRANSLUCIDOS = new Set(['piso', 'piso_lajotado', 'laje', 'forro', 'telha', 'divisoria_sanitaria', 'pilar', 'viga', 'edificio-modular']);
  const DUR = { bloqueio: 800, cabeca1: 320, cabeca2: 450, armacao: 620, saida: 450 };

  // ─────────────────────────── persistência (IndexedDB) ───────────────────────────
  const Estado = {
    _db: null,
    abrir() { if (this._db) return this._db; this._db = new Promise((ok) => { try { if (!window.indexedDB) return ok(null); const r = indexedDB.open('od-modular', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('estado'); } catch (e) { /* ignora */ } }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }); return this._db; },
    gravar(k, v) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(false); try { const tx = db.transaction('estado', 'readwrite'); tx.objectStore('estado').put(v, k); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); } catch (e) { ok(false); } })); },
    ler(k) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(null); try { const r = db.transaction('estado').objectStore('estado').get(k); r.onsuccess = () => ok(r.result == null ? null : r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } })); },
  };

  // ─────────────────────────── camada de rótulos (CSS2D "leve") ───────────────────────────
  class CSS2DLabelLayer {
    constructor(container) {
      this.el = document.createElement('div'); this.el.className = 'spy-rotulos';
      this.el.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3;font:600 11px/1.25 system-ui,sans-serif';
      const ov = container.querySelector('.spy-oculos, .spy-oculos3d'); if (ov && ov.nextSibling) container.insertBefore(this.el, ov.nextSibling); else container.appendChild(this.el); this.itens = []; this._v = null;
    }
    definir(lista) {
      this.itens.forEach((i) => i.el.remove()); this.itens = lista.map((d) => {
        const el = document.createElement('div'); el.className = 'spy-rotulo'; el.textContent = d.texto;
        el.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;padding:2px 6px;border-radius:4px;background:rgba(4,10,18,.78);border:1px solid ' + (d.cor || '#7dd3fc') + ';color:' + (d.cor || '#e0f2fe') + ';text-shadow:0 0 6px ' + (d.cor || '#7dd3fc') + ';transform:translate(-50%,-100%);display:none';
        this.el.appendChild(el); return { el, p: d.p, cor: d.cor };
      });
    }
    /** Projeta cada rótulo (como CSS2DRenderer.render): só os à frente da câmera, até 45 m, no máximo 60. */
    render(eng, cont) {
      const cam = eng && eng.camera3, T = eng && eng.THREE; if (!cam || !T || !this.itens.length) return;
      const v = this._v || (this._v = new T.Vector3()), cv = eng.renderer && eng.renderer.domElement; if (!cv) return;
      const rc = cv.getBoundingClientRect(), ro = cont.getBoundingClientRect(), cp = cam.position, vis = [];
      this.itens.forEach((it) => { const d = Math.hypot(it.p.x - cp.x, it.p.y - cp.y, it.p.z - cp.z); if (d > 45) { it.el.style.display = 'none'; return; } v.set(it.p.x, it.p.y, it.p.z).project(cam); if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { it.el.style.display = 'none'; return; } vis.push({ it, d, x: (v.x + 1) / 2 * rc.width + rc.left - ro.left, y: (1 - v.y) / 2 * rc.height + rc.top - ro.top }); });
      vis.sort((a, b) => a.d - b.d); vis.forEach((s, i) => { if (i >= 60) { s.it.el.style.display = 'none'; return; } s.it.el.style.display = 'block'; s.it.el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) translate(-50%,-100%)'; s.it.el.style.opacity = String(Math.max(0.35, 1 - s.d / 50)); });
    }
    destruir() { this.itens.forEach((i) => i.el.remove()); this.itens = []; this.el.remove(); }
  }

  // ─────────────────────────── o óculos ───────────────────────────
  class SpyGlassesDebug {
    constructor() { this.ativo = false; this.fase = 0; this._bloqueioAte = 0; this._tweens = []; this._clones = new Map(); this._trocadas = new Set(); this._vistas = new WeakSet(); this._overlay = null; this._rotulos = null; this._tVarre = 0; this._tRot = 0; this._t = 0; this._instalado = false; this._eng = null; }

    /** Método público pedido no prompt: liga (true) / desliga (false) a sequência cinematográfica. */
    toggleSpyGlassesDebug(isActive) {
      isActive = !!isActive; const V = window.View3D, eng = V && V._engine;
      this._pararTweens();
      Estado.gravar('oculos', { ativo: isActive, em: Date.now() });
      if (!eng || !V._container) { this.ativo = isActive; this.fase = 0; return false; }   /* sem 3D aberto: liga quando abrir */
      this._instalarBloqueio();
      if (isActive) return this._ligar(V, eng);
      return this._desligar(V, eng);
    }

    // FASE 1 — bloqueio + cabeça + armação
    _ligar(V, eng) {
      this.ativo = true; this.fase = 1; this._eng = eng; this._instalarBloqueio(); const TW = window.TWEEN, cam = V._camera;
      this._bloqueioAte = performance.now() + DUR.bloqueio; if (V._keys) Object.keys(V._keys).forEach((k) => { V._keys[k] = false; });
      this._removerOverlay(); this._estilo(); if (getComputedStyle(V._container).position === 'static') V._container.style.position = 'relative';
      const ini = cam ? { pitch: cam.pitch || 0, y: cam.y } : null;
      if (TW && TW.Tween && cam) {
        const c = { k: 0 }, ease = TW.Easing && TW.Easing.Quadratic ? TW.Easing.Quadratic : null;
        const t1 = new TW.Tween(c).to({ k: 1 }, DUR.cabeca1).easing(ease ? ease.Out : (t) => t).onUpdate(() => { cam.pitch = ini.pitch - 0.09 * c.k; cam.y = ini.y - 0.04 * c.k; });
        const t2 = new TW.Tween(c).to({ k: 0 }, DUR.cabeca2).easing(ease ? ease.InOut : (t) => t).onUpdate(() => { cam.pitch = ini.pitch - 0.09 * c.k; cam.y = ini.y - 0.04 * c.k; });
        t1.chain(t2); t1.start(); this._tweens.push(t1, t2);
      }
      /* [243ª] "Use um óculos 3D de verdade na animação" — modelo 3D (armação, lentes, ponte, hastes) vindo na direção do rosto até as lentes
         cobrirem a vista; ao terminar, o óculos SOME (nada dele fica na tela) e entram só os destaques + o efeito escolhido nas Configurações 3D. */
      this._pararOculos3D();   /* [246ª] cancela uma retirada em andamento */
      const fim = () => { if (!this.ativo) return; this._fase2(eng); this._fase3(V, eng); };
      if (!this._animarOculos3D(V._container, eng, fim)) fim();
      return true;
    }
    // FASE 2 — raio-X: paredes, lajes, pisos lajotados e tetos a 20 %
    _fase2(eng) { this.fase = 2; this._varrer(eng); }
    // FASE 3 — neon por ramal + rótulos + efeito de tela (sem nenhuma parte do óculos)
    _fase3(V, eng) { this.fase = 3; this._varrer(eng); if (!this._rotulos) this._rotulos = new CSS2DLabelLayer(V._container); this._atualizarRotulos(V); this._montarEfeito(V._container); }

    _desligar(V, eng) {
      this.ativo = false; this.fase = 0; this._restaurar(); if (this._rotulos) { this._rotulos.destruir(); this._rotulos = null; }
      this._pararOculos3D();
      /* [246ª] "no modo Debug, deve ter a animação da retirada do óculos também": o mesmo óculos 3D aparece encostado no rosto e sai — puxado
         para a frente e para baixo, girando —, com um leve aceno da cabeça; o efeito de tela some junto. Religar no meio cancela a retirada. */
      try { if (V && V._container && eng) this._animarRetirada3D(V._container, eng, V); } catch (e) { /* ignora */ }
      const ov = this._overlay; if (!ov) return true;
      ov.style.transition = 'opacity ' + DUR.saida + 'ms ease-in'; ov.style.opacity = '0';
      const alvo = ov; setTimeout(() => { if (!this.ativo && this._overlay === alvo) this._removerOverlay(); else if (alvo !== this._overlay) alvo.remove(); }, DUR.saida + 30);
      return true;
    }

    // ── [243ª] óculos 3D da animação: cena própria num canvas transparente por cima do 3D, só durante a animação (~1,5 s) ──
    _modeloOculos(T) {
      const g = new T.Group(), armacao = new T.MeshStandardMaterial({ color: 0x111827, metalness: 0.55, roughness: 0.32 });
      const friso = new T.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.4 });
      const lenteM = new T.MeshPhysicalMaterial ? new T.MeshPhysicalMaterial({ color: 0x67e8f9, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false });
      const arredRet = (w, h, r, cx) => { const sh = new T.Shape(), x0 = cx - w / 2, y0 = -h / 2; sh.moveTo(x0 + r, y0); sh.lineTo(x0 + w - r, y0); sh.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); sh.lineTo(x0 + w, y0 + h - r * 1.6); sh.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r * 1.6, y0 + h); sh.lineTo(x0 + r * 1.6, y0 + h); sh.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r * 1.6); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0); return sh; };
      const LW = 0.056, LH = 0.042, CX = 0.034, BORDA = 0.0045;
      [-1, 1].forEach((lado) => {
        const ext = arredRet(LW + BORDA * 2, LH + BORDA * 2, 0.014, lado * CX), furo = arredRet(LW, LH, 0.011, lado * CX); ext.holes.push(furo);
        const aro = new T.Mesh(new T.ExtrudeGeometry(ext, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 10 }), armacao); aro.position.z = -0.0025; g.add(aro);
        const lente = new T.Mesh(new T.ShapeGeometry(furo, 10), lenteM); lente.position.z = 0.0005; g.add(lente);
        /* dobradiça + haste (vai para trás, na direção do rosto) */
        const xd = lado * (CX + LW / 2 + BORDA + 0.002);
        const dob = new T.Mesh(new T.BoxGeometry(0.006, 0.010, 0.010), armacao); dob.position.set(xd, LH * 0.28, 0.004); g.add(dob);
        const haste = new T.Mesh(new T.BoxGeometry(0.0035, 0.0045, 0.135), armacao); haste.position.set(xd + lado * 0.0012, LH * 0.28, 0.0055 + 0.0675); g.add(haste);
        const ponta = new T.Mesh(new T.BoxGeometry(0.0035, 0.024, 0.006), armacao); ponta.position.set(xd + lado * 0.0012, LH * 0.28 - 0.011, 0.139); ponta.rotation.x = 0.35; g.add(ponta);
        const linha = new T.Mesh(new T.BoxGeometry(0.0008, 0.0012, 0.12), friso); linha.position.set(xd + lado * 0.0032, LH * 0.28 + 0.0012, 0.072); g.add(linha);
      });
      const ponte = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-CX + LW / 2, LH * 0.22, 0), new T.Vector3(0, LH * 0.42, -0.002), new T.Vector3(CX - LW / 2, LH * 0.22, 0)), 12, 0.0022, 6, false), armacao); g.add(ponte);
      const barra = new T.Mesh(new T.BoxGeometry(CX * 2 + LW + BORDA * 2, 0.004, 0.006), friso); barra.position.set(0, LH / 2 + BORDA + 0.0005, 0); g.add(barra);
      [-1, 1].forEach((lado) => { const pl = new T.Mesh(new T.SphereGeometry(0.0035, 10, 8), friso); pl.position.set(lado * 0.0065, -0.006, 0.006); pl.scale.set(0.7, 1, 0.5); g.add(pl); });
      return g;
    }
    /** [294ª] Configurações 3D › Debug › "Modelo do óculos": 'esportivo' (padrão, novo) ou 'classico' (o de antes, aros retangulares) */
    _modeloEscolhido(T) { const c = (window.MapConfig && MapConfig._cache) || {}, m = c.debugOculosModelo; return m === 'classico' ? this._modeloOculos(T) : m === 'aro-inteiro' ? this._modeloOculosAroInteiro(T) : this._modeloOculosEsportivo(T); }
    /** [295ª rodada, 27/10/2026] Pedido (verbatim): "Pesquise sobre algum outro óculos esportivo com toda a armação, não lente única. Depois,
     *  acrescente as opções de óculos." — esportivo de ARO INTEIRO ("full-rim wrap"): duas lentes, cada uma com o aro em volta, na mesma curva
     *  de base 8 dos óculos de esporte (envolvente), formato retangular arredondado que afina e desce para as têmporas (varredura esportiva),
     *  ponte dupla (barra de cima + ponte do nariz), plaquetas de borracha, hastes esculpidas com ponteira. Aro de nylon/TR-90 grafite fosco com
     *  friso laranja; lentes espelhadas "fogo" (âmbar → vermelho → fumê). Medidas reais: lente 58 mm × 40 mm, ponte 16 mm, frente 142 mm,
     *  hastes 128 mm. Marca nenhuma — desenho genérico. */
    _modeloOculosAroInteiro(T) {
      const g = new T.Group(), R = 0.066, RV = 0.12, L = 0.142, H = 0.05, uc = 0.037, a = 0.0285, b = 0.0205;
      const aroM = new T.MeshStandardMaterial({ color: 0x1f242c, metalness: 0.15, roughness: 0.62 });
      const borracha = new T.MeshStandardMaterial({ color: 0x3a3f47, metalness: 0, roughness: 0.95 });
      const friso = new T.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xc2410c, emissiveIntensity: 1.0, metalness: 0.2, roughness: 0.35 });
      const dobra = (u, v) => [R * Math.sin(u / R), v, R * (1 - Math.cos(u / R)) + (v * v) / (2 * RV)];
      /* contorno de uma lente (lado +u) em (u, v): retângulo arredondado (superelipse) que afina e desce para fora; canto de baixo do nariz mais aberto */
      const contorno = (n) => {
        const pts = [];
        for (let i = 0; i < n; i++) {
          const t = i / n * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), e = 2 / 3.4;
          const su = Math.sign(c) * Math.pow(Math.abs(c), e), sv = Math.sign(sn) * Math.pow(Math.abs(sn), e);
          const k = su, nariz = su < 0 && sv < 0 ? 1 - 0.32 * Math.pow(Math.max(0, -su) * Math.max(0, -sv), 1.2) : 1;
          pts.push([uc + a * su * (su < 0 && sv < 0 ? nariz : 1), b * sv * (1 - 0.16 * k) * (su < 0 && sv < 0 ? nariz : 1) - 0.0045 * Math.max(0, k)]);
        }
        return pts;
      };
      const C = contorno(64);
      /* lentes: grade dobrada no cilindro, silhueta pelo alfa de uma textura (as duas lentes no mesmo canvas) */
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 180; const c = cv.getContext('2d'), Wp = 512, Hp = 180;
      const px = (u) => (u / L + 0.5) * Wp, py = (v) => (0.5 - v / H) * Hp;
      const lente = (lado) => { c.beginPath(); C.forEach(([u, v], i) => (i ? c.lineTo(px(lado * u), py(v)) : c.moveTo(px(lado * u), py(v)))); c.closePath(); };
      [-1, 1].forEach((lado) => {
        const gr = c.createLinearGradient(px(lado * (uc - a)), py(b), px(lado * (uc + a)), py(-b)); gr.addColorStop(0, 'rgba(120,53,15,0.55)'); gr.addColorStop(0.45, 'rgba(220,38,38,0.6)'); gr.addColorStop(1, 'rgba(251,146,60,0.78)');
        lente(lado); c.fillStyle = gr; c.fill();
        const br = c.createLinearGradient(0, py(b), 0, py(-b)); br.addColorStop(0, 'rgba(255,255,255,0.32)'); br.addColorStop(0.4, 'rgba(255,255,255,0.05)'); br.addColorStop(1, 'rgba(255,255,255,0)'); lente(lado); c.fillStyle = br; c.fill();
      });
      const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
      const lgeo = new T.PlaneGeometry(L, H, 72, 18), lp = lgeo.attributes.position;
      for (let i = 0; i < lp.count; i++) { const d = dobra(lp.getX(i), lp.getY(i)); lp.setXYZ(i, d[0], d[1], d[2]); }
      lgeo.computeVertexNormals();
      g.add(new T.Mesh(lgeo, new T.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.4, transparent: true, alphaTest: 0.03, metalness: 0.2, roughness: 0.15, side: T.DoubleSide, depthWrite: false })));
      /* aros: tubo fechado acompanhando o contorno de cada lente, um pouco à frente dela; friso laranja na parte de cima */
      [-1, 1].forEach((lado) => {
        const aro = C.map(([u, v]) => { const d = dobra(lado * u, v); return new T.Vector3(d[0], d[1], d[2] - 0.0012); });
        const tubo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(aro, true), 96, 0.0029, 8, true), aroM); tubo.scale.z = 0.8; g.add(tubo);
        const topo = C.filter(([u, v]) => v > b * 0.55).sort((p, q) => p[0] - q[0]).map(([u, v]) => { const d = dobra(lado * u, v + 0.0026); return new T.Vector3(d[0], d[1], d[2] - 0.0034); });
        if (topo.length > 3) g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(topo), 32, 0.0008, 6, false), friso));
      });
      /* ponte dupla: barra de cima (sobrancelha) e ponte do nariz */
      const ponte = (v0, v1, r) => { const pts = []; for (let k = 0; k <= 10; k++) { const u = -(uc - a + 0.002) + 2 * (uc - a + 0.002) * k / 10, v = v0 + (v1 - v0) * Math.sin(Math.PI * k / 10); const d = dobra(u, v); pts.push(new T.Vector3(d[0], d[1], d[2] - 0.0016)); } return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, r, 8, false), aroM); };
      g.add(ponte(b * 0.86, b * 0.95, 0.0027)); g.add(ponte(b * 0.2, b * 0.42, 0.0021));
      [-1, 1].forEach((lado) => { const d = dobra(lado * 0.0105, -b * 0.35), m = new T.Mesh(new T.SphereGeometry(0.0045, 12, 8), borracha); m.position.set(d[0], d[1], d[2] + 0.007); m.scale.set(0.55, 1.2, 0.6); m.rotation.z = -lado * 0.35; g.add(m); });
      /* hastes: saem da ponta de fora do aro, grossas na dobradiça e afinando, com ponteira de borracha e friso */
      [-1, 1].forEach((lado) => {
        const d = dobra(lado * (uc + a + 0.0035), b * 0.42), ang = lado * 0.05;
        const hg = new T.BoxGeometry(0.0048, 0.012, 0.128, 1, 1, 8); hg.translate(0, 0, 0.064);
        const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const t = hp.getZ(i) / 0.128; hp.setY(i, hp.getY(i) * (1 - 0.45 * t) - 0.004 * t * t); }
        hg.computeVertexNormals();
        const haste = new T.Mesh(hg, aroM); haste.position.set(d[0], d[1], d[2]); haste.rotation.y = ang; g.add(haste);
        const ponta = new T.Mesh(new T.BoxGeometry(0.0056, 0.0072, 0.04), borracha); ponta.position.set(0, -0.0052, 0.11); ponta.rotation.x = 0.12; haste.add(ponta);
        const fr = new T.Mesh(new T.BoxGeometry(0.0008, 0.0016, 0.06), friso); fr.position.set(lado * 0.0025, 0.0018, 0.036); haste.add(fr);
        const dob = new T.Mesh(new T.BoxGeometry(0.0075, 0.013, 0.011), aroM); dob.position.set(d[0] - lado * 0.001, d[1], d[2] - 0.002); g.add(dob);
      });
      g.userData.aroInteiro = true;
      return g;
    }
    /** [294ª] Pedido: "óculos 3D de debug mais no estilo esportivo, não quadrado com cantos arredondados como está atualmente. Mantenha o antigo
     *  e faça este novo, pesquise por um formato esportivo." — óculos esportivo "wrap-around" de lente ESCUDO (uma peça só, sem aro em volta):
     *    • lente com curvatura de base 8 (a curva alta dos óculos de esporte — "cria o formato envolvente"; raio ≈ 0,53/8 m ≈ 66 mm na
     *      horizontal) e leve curva vertical; recorte do nariz embaixo; espelhada "iridium" (degradê ciano → violeta → âmbar nas pontas);
     *    • meia armação: só a barra de cima (onde a lente é presa), preta fosca com friso neon; plaquetas de borracha no nariz;
     *    • hastes esculpidas, mais grossas na dobradiça e afinando, com ponteiras de borracha (aderência) e friso.
     *  Medidas reais: lente 14 cm de arco × 5 cm, hastes de 13 cm. A geometria da lente é uma grade dobrada no cilindro (a silhueta vem do
     *  alfa de uma textura de canvas), para a curva ficar lisa. */
    _modeloOculosEsportivo(T) {
      const g = new T.Group(), R = 0.066, RV = 0.12, L = 0.142, H = 0.05;
      const preto = new T.MeshStandardMaterial({ color: 0x0b0f14, metalness: 0.25, roughness: 0.55 });
      const borracha = new T.MeshStandardMaterial({ color: 0x2b3038, metalness: 0, roughness: 0.95 });
      const neon = new T.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 1.1, metalness: 0.2, roughness: 0.35 });
      /* posição na lente dobrada: u (arco, m) e v (altura, m) → (x, y, z) — a lente envolve na direção do rosto (+z) */
      const dobra = (u, v) => [R * Math.sin(u / R), v, R * (1 - Math.cos(u / R)) + (v * v) / (2 * RV)];
      /* silhueta da lente escudo (alfa) + degradê espelhado */
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 180; const c = cv.getContext('2d'), W = 512, Hp = 180;
      const px = (u) => (u / L + 0.5) * W, py = (v) => (0.5 - v / H) * Hp;
      const forma = () => {
        c.beginPath(); c.moveTo(px(-L / 2 + 0.006), py(H / 2 - 0.004));
        c.bezierCurveTo(px(-L / 4), py(H / 2 + 0.001), px(L / 4), py(H / 2 + 0.001), px(L / 2 - 0.006), py(H / 2 - 0.004));   /* topo quase reto */
        c.bezierCurveTo(px(L / 2 + 0.001), py(H / 2 - 0.012), px(L / 2 - 0.001), py(-H * 0.18), px(L / 2 - 0.014), py(-H * 0.36));   /* ponta externa arredondada */
        c.bezierCurveTo(px(L / 2 - 0.03), py(-H / 2 - 0.002), px(0.03), py(-H / 2 + 0.001), px(0.013), py(-H * 0.24));   /* lóbulo de baixo */
        c.bezierCurveTo(px(0.007), py(-H * 0.02), px(-0.007), py(-H * 0.02), px(-0.013), py(-H * 0.24));   /* recorte do nariz */
        c.bezierCurveTo(px(-0.03), py(-H / 2 + 0.001), px(-L / 2 + 0.03), py(-H / 2 - 0.002), px(-L / 2 + 0.014), py(-H * 0.36));
        c.bezierCurveTo(px(-L / 2 + 0.001), py(-H * 0.18), px(-L / 2 - 0.001), py(H / 2 - 0.012), px(-L / 2 + 0.006), py(H / 2 - 0.004));
        c.closePath();
      };
      const gr = c.createLinearGradient(0, 0, W, Hp); gr.addColorStop(0, 'rgba(251,191,36,0.78)'); gr.addColorStop(0.22, 'rgba(168,85,247,0.6)'); gr.addColorStop(0.5, 'rgba(34,211,238,0.42)'); gr.addColorStop(0.78, 'rgba(168,85,247,0.6)'); gr.addColorStop(1, 'rgba(251,191,36,0.78)');
      forma(); c.fillStyle = gr; c.fill();
      const br = c.createLinearGradient(0, 0, 0, Hp); br.addColorStop(0, 'rgba(255,255,255,0.35)'); br.addColorStop(0.35, 'rgba(255,255,255,0.06)'); br.addColorStop(1, 'rgba(255,255,255,0)'); forma(); c.fillStyle = br; c.fill();   /* reflexo do céu em cima */
      c.lineWidth = 3; c.strokeStyle = 'rgba(15,23,42,0.85)'; forma(); c.stroke();   /* borda lapidada da lente */
      const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
      const lgeo = new T.PlaneGeometry(L, H, 72, 18), lp = lgeo.attributes.position;
      for (let i = 0; i < lp.count; i++) { const d = dobra(lp.getX(i), lp.getY(i)); lp.setXYZ(i, d[0], d[1], d[2]); }
      lgeo.computeVertexNormals();
      const lenteM = new T.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45, transparent: true, alphaTest: 0.03, metalness: 0.2, roughness: 0.15, side: T.DoubleSide, depthWrite: false });   /* espelhado sem mapa de ambiente: o brilho do degradê vem do emissivo */
      g.add(new T.Mesh(lgeo, lenteM));
      /* barra de cima (meia armação) + friso neon */
      const ptsBarra = [], ptsFriso = [];
      for (let k = 0; k <= 24; k++) { const u = -L / 2 + 0.005 + (L - 0.01) * k / 24, v = H / 2 - 0.0035 + 0.0012 * Math.cos(Math.PI * (k / 24 - 0.5)); const d = dobra(u, v); ptsBarra.push(new T.Vector3(d[0], d[1] + 0.0012, d[2] - 0.0015)); const f = dobra(u, v + 0.003); ptsFriso.push(new T.Vector3(f[0], f[1] + 0.0018, f[2] - 0.0022)); }
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ptsBarra), 48, 0.0032, 8, false), preto));
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ptsFriso.slice(3, 22)), 32, 0.0009, 6, false), neon));
      /* plaquetas do nariz */
      [-1, 1].forEach((lado) => { const d = dobra(lado * 0.009, -H * 0.12), m = new T.Mesh(new T.SphereGeometry(0.0045, 12, 8), borracha); m.position.set(d[0], d[1], d[2] + 0.007); m.scale.set(0.55, 1.2, 0.6); m.rotation.z = -lado * 0.35; g.add(m); });
      /* hastes esculpidas: grossas na dobradiça, afinando; ponteira de borracha; friso */
      [-1, 1].forEach((lado) => {
        const d = dobra(lado * (L / 2 - 0.004), H * 0.2), a = lado * 0.06;
        const hg = new T.BoxGeometry(0.0045, 0.013, 0.13, 1, 1, 8); hg.translate(0, 0, 0.065);
        const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const t = hp.getZ(i) / 0.13; hp.setY(i, hp.getY(i) * (1 - 0.5 * t) - 0.004 * t * t); }
        hg.computeVertexNormals();
        const haste = new T.Mesh(hg, preto); haste.position.set(d[0], d[1], d[2]); haste.rotation.y = a; g.add(haste);
        const ponta = new T.Mesh(new T.BoxGeometry(0.0055, 0.0075, 0.042), borracha); ponta.position.set(0, -0.0055, 0.112); ponta.rotation.x = 0.12; haste.add(ponta);
        const friso = new T.Mesh(new T.BoxGeometry(0.0008, 0.0016, 0.07), neon); friso.position.set(lado * 0.0024, 0.002, 0.04); haste.add(friso);
        const dob = new T.Mesh(new T.BoxGeometry(0.007, 0.014, 0.012), preto); dob.position.set(d[0] - lado * 0.001, d[1], d[2] - 0.002); g.add(dob);
      });
      g.userData.esportivo = true;
      return g;
    }
    _animarOculos3D(cont, eng, onFim) {
      const T = (eng && eng.THREE) || window.THREE; if (!T || !T.WebGLRenderer) return false;
      let ren; try { ren = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { return false; }
      const r = cont.getBoundingClientRect(), W = Math.max(2, r.width), H = Math.max(2, r.height);
      ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); ren.setSize(W, H, false); ren.setClearColor(0x000000, 0);
      const cv = ren.domElement; cv.className = 'spy-oculos3d'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
      const c3 = eng.renderer && eng.renderer.domElement; if (c3 && c3.parentElement === cont) cont.insertBefore(cv, c3.nextSibling); else cont.appendChild(cv);
      const cena = new T.Scene(), fov = (eng.camera3 && eng.camera3.fov) || 72, cam = new T.PerspectiveCamera(fov, W / H, 0.004, 5);
      cena.add(new T.HemisphereLight(0xe0f2fe, 0x0f172a, 1.1)); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(0.4, 0.8, 1); cena.add(dl);
      const rim = new T.PointLight(0x22d3ee, 2.2, 1.5); rim.position.set(-0.2, 0.05, -0.2); cena.add(rim);
      const oc = this._modeloEscolhido(T); cena.add(oc);
      /* o óculos vem do alto/à frente, gira de frente para o rosto e encosta: no fim as lentes passam da borda da vista */
      const meiaAltura = Math.tan(fov * Math.PI / 360), dFim = 0.034;
      const t0 = performance.now(), D = DUR.armacao + 520, eo = (x) => 1 - Math.pow(1 - x, 3), lerp = (a, b, k) => a + (b - a) * k;
      const st = { ren, cv, cena, raf: 0, T };
      const passo = () => {
        const k = Math.min(1, (performance.now() - t0) / D), e = eo(k);
        const z = -lerp(0.62, dFim, e), y = lerp(meiaAltura * 0.62 * 1.1, -0.004, eo(Math.min(1, k * 1.2)));   /* começa acima da vista e desce até a altura dos olhos */
        oc.position.set(0, y, z); oc.rotation.set(lerp(-0.9, 0.04, eo(Math.min(1, k * 1.3))), lerp(0.55, 0, e), lerp(-0.25, 0, e));
        cv.style.opacity = k < 0.82 ? '1' : String(Math.max(0, 1 - (k - 0.82) / 0.18));
        try { ren.render(cena, cam); } catch (er) { /* ignora */ }
        if (k < 1 && this.ativo) st.raf = requestAnimationFrame(passo); else { this._pararOculos3D(); if (this.ativo) onFim(); }
      };
      this._oc3d = st; st.raf = requestAnimationFrame(passo); return true;
    }
    /** [246ª] retirada do óculos: começa encostado (lentes cobrindo a vista) e sai para a frente/baixo, girando, em ~1 s */
    _animarRetirada3D(cont, eng, V) {
      const T = (eng && eng.THREE) || window.THREE; if (!T || !T.WebGLRenderer) return false;
      let ren; try { ren = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { return false; }
      const r = cont.getBoundingClientRect(), W = Math.max(2, r.width), H = Math.max(2, r.height);
      ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); ren.setSize(W, H, false); ren.setClearColor(0x000000, 0);
      const cv = ren.domElement; cv.className = 'spy-oculos3d spy-retirada'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
      const c3 = eng.renderer && eng.renderer.domElement; if (c3 && c3.parentElement === cont) cont.insertBefore(cv, c3.nextSibling); else cont.appendChild(cv);
      const cena = new T.Scene(), fov = (eng.camera3 && eng.camera3.fov) || 72, cam = new T.PerspectiveCamera(fov, W / H, 0.004, 5);
      cena.add(new T.HemisphereLight(0xe0f2fe, 0x0f172a, 1.1)); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(0.4, 0.8, 1); cena.add(dl);
      const oc = this._modeloEscolhido(T); cena.add(oc);
      const meiaAltura = Math.tan(fov * Math.PI / 360), D = DUR.armacao + 380, t0 = performance.now(), ei = (x) => x * x * x, lerp = (a, b, k) => a + (b - a) * k;
      const c = V && V._camera, p0 = c ? c.pitch || 0 : 0;
      const st = { ren, cv, cena, raf: 0, T };
      const passo = () => {
        const k = Math.min(1, (performance.now() - t0) / D), e = ei(k), s = Math.sin(Math.PI * Math.min(1, k * 1.4));
        oc.position.set(lerp(0, 0.05, e), lerp(-0.004, -meiaAltura * 0.75, e), -lerp(0.034, 0.5, e));
        oc.rotation.set(lerp(0.04, 0.95, e), lerp(0, -0.6, e), lerp(0, 0.3, e));
        if (c && !this.ativo) c.pitch = p0 + 0.07 * s;   /* aceno: a cabeça abaixa um pouco e volta */
        cv.style.opacity = k < 0.1 ? String(k / 0.1) : k < 0.8 ? '1' : String(Math.max(0, 1 - (k - 0.8) / 0.2));
        try { ren.render(cena, cam); } catch (er) { /* ignora */ }
        if (k < 1 && !this.ativo) st.raf = requestAnimationFrame(passo); else { if (c && !this.ativo) c.pitch = p0; if (this._oc3d === st) this._pararOculos3D(); }
      };
      this._oc3d = st; st.raf = requestAnimationFrame(passo); return true;
    }
    _pararOculos3D() {
      const st = this._oc3d; if (!st) return; this._oc3d = null; cancelAnimationFrame(st.raf);
      st.cena.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); });
      try { st.ren.dispose(); if (st.ren.forceContextLoss) st.ren.forceContextLoss(); } catch (e) { /* ignora */ } st.cv.remove();
    }

    // ── materiais ──
    _modoDe(pk, map) {
      if (!pk) return null; if (pk.type === 'wall') return 'transl';
      const o = pk.ref; if (!o || !o.tipo) return null;
      const f = window.ODInstalacoes && ODInstalacoes.familiaDe(o); if (f) return f;
      if (o.tipo === 'luminaria' && o.eletrica && o.eletrica.circuitoId) return null;
      if (TRANSLUCIDOS.has(o.tipo)) return 'transl'; void map; return null;
    }
    _clone(m, modo) {
      const k = m.uuid + '|' + modo; let c = this._clones.get(k); if (c) return c;
      c = m.clone(); c.userData = { spy: modo };
      if (modo === 'transl') { c.transparent = true; c.opacity = Math.min(m.opacity == null ? 1 : m.opacity, 0.2); c.depthWrite = false; }
      else { const cor = NEON[modo]; if (c.emissive) { c.emissive.setHex(cor); c.emissiveIntensity = 1.2; } else if (c.color) c.color.setHex(cor); c.userData.neon = true; }
      c.needsUpdate = true; this._clones.set(k, c); return c;
    }
    _varrer(eng) {
      if (!eng || !eng._pickMeshes) return; const map = window.View3D && View3D._map; let trocou350 = false;
      eng._pickMeshes.forEach((mesh) => {
        if (this._vistas.has(mesh)) return; this._vistas.add(mesh); if (!mesh.isMesh || !mesh.material) return;
        const modo = this._modoDe(mesh.userData && mesh.userData.pick, map); if (!modo) return;
        if (this.fase < 3 && modo !== 'transl') { this._vistas.delete(mesh); return; }   /* neon só na fase 3 */
        const orig = mesh.material; mesh.userData._spyOrig = orig;
        mesh.material = Array.isArray(orig) ? orig.map((m) => this._clone(m, modo)) : this._clone(orig, modo); this._trocadas.add(mesh); trocou350 = true;
      });
      if (trocou350) { try { if (window.Assador && Assador.refazerTudo) Assador.refazerTudo(); } catch (e) { /* ignora */ } }
    }
    _restaurar() {
      this._trocadas.forEach((mesh) => { if (mesh.userData && mesh.userData._spyOrig) { mesh.material = mesh.userData._spyOrig; delete mesh.userData._spyOrig; } });
      this._trocadas.clear(); this._clones.forEach((c) => { try { c.dispose(); } catch (e) { /* ignora */ } }); this._clones.clear(); this._vistas = new WeakSet();
      try { if (window.Assador && Assador.refazerTudo) Assador.refazerTudo(); } catch (e) { /* ignora */ }   /* [350ª] células assadas com os clones translúcidos são refeitas com o material original */
    }

    // ── rótulos: IPs, cômodos, disjuntores ──
    _atualizarRotulos(V) {
      const map = V._map; if (!map || !this._rotulos) return; const H = (+map.alturaPiso) || 2.8, out = [], cam = V._camera;
      const andarCam = cam ? Math.floor((cam.y - 1.0) / H) : 0;
      const yDe = (o, extra) => (o.piso || 0) * H + (+o.elevacao || 0) + (extra || 0);
      const circ = (map.eletrica && map.eletrica.circuitos) || [];
      (map.objects || []).forEach((o) => {
        if (o.visibility === false) return;
        if (o.tipo === 'quadro-distribuicao' || o.tipo === 'disjuntor') {
          const cs = circ.filter((c) => c.quadroId === o.id), e = o.eletrica || {};
          const txt = '⚡ ' + (e.nomeQuadro || o.nome || 'Quadro') + (e.ligado === false ? ' — SEM ENERGIA' : '') + (cs.length ? ' · ' + cs.map((c) => (c.nome || '').split(' (')[0] + ' ' + c.disjuntorA + 'A' + (c.desarmado ? ' ✖' : c.ligado === false ? ' ○' : ' ●')).join(' · ') : '');
          out.push({ p: { x: o.x, y: yDe(o, 2.0), z: o.y }, texto: txt, cor: NEON_CSS.eletrica });
        }
        const ip = (o.rede && o.rede.ip) || o.ip || (o.config && o.config.ip);
        if (ip && typeof ip === 'string') out.push({ p: { x: o.x, y: yDe(o, 0.75), z: o.y }, texto: '🌐 ' + ip + (o.rede && o.rede.link === false ? ' (sem link)' : '') + (o.rede && o.rede.vlan ? ' · VLAN ' + o.rede.vlan : ''), cor: NEON_CSS.dados });
        if (o.tipo === 'difusor-ar' && o.hvac && o.hvac.soprando === false) out.push({ p: { x: o.x, y: yDe(o, -0.3), z: o.y }, texto: '🌬️ sem ar', cor: NEON_CSS.hvac });
        if (o.semAgua && o.edificio && o.edificio.papel === 'vaso') out.push({ p: { x: o.x, y: yDe(o, 1.0), z: o.y }, texto: '🚱 sem água', cor: NEON_CSS.agua });
      });
      ((map.eletrica && map.eletrica.comodos) || []).forEach((c) => { if (!c.pontos || !c.pontos.length || /^Cômodo \d+$/.test(c.rotulo || '')) return; let x = 0, z = 0; c.pontos.forEach((p) => { x += p[0]; z += p[1]; }); out.push({ p: { x: x / c.pontos.length, y: (c.piso || 0) * H + 2.1, z: z / c.pontos.length }, texto: '🏷️ ' + c.rotulo, cor: '#e0f2fe' }); });
      const MB = window.ModularBuildingEngine; if (MB) MB.totens(map).forEach((mk) => {
        const b = MB.norm(mk.modular), P = MB.xf(b), N = b.andares, nu = MB.NUCLEO, uso = MB.USOS[b.uso];
        /* [213ª] prédio gerado por perfil (arranha-céu): as salas reais de cada andar vêm do próprio gerador (mk.modular.salas) */
        if (Array.isArray(mk.modular.salas) && mk.modular.salas.length) { mk.modular.salas.forEach((sx) => { if (Math.abs(sx.andar - andarCam) > 1) return; const q = P(sx.u, sx.v); out.push({ p: { x: q.x, y: sx.andar * H + 2.2, z: q.y }, texto: '🏷️ ' + sx.nome + ' · ' + MB.rotAndar(sx.andar, N), cor: '#e0f2fe' }); }); return; }
        for (let k = Math.max(0, andarCam - 1); k <= Math.min(N - 1, andarCam + 1); k++) {
          const y = k * H + 2.2, sala = (nome, u, v) => { const q = P(u, v); out.push({ p: { x: q.x, y, z: q.y }, texto: '🏷️ ' + nome + ' · ' + MB.rotAndar(k, N), cor: '#e0f2fe' }); };
          sala('Escada de segurança', -5.0, 0); sala('Hall dos elevadores', -0.5, 1.2); sala('Shaft técnico', 1.9, -2.4); sala('Sanitário masc.', 4.5, -1.8); sala('Sanitário fem.', 4.5, 1.8);
          sala(uso.escritorio, -b.largura / 4, b.profundidade / 4); sala(uso.escritorio, b.largura / 4, b.profundidade / 4); void nu;
        }
      });
      this._rotulos.definir(out);
    }

    // ── [243ª] efeito de tela depois da animação (Configurações 3D › 🐞 Debug › "Efeito visual do debug") ──
    _cfgEfeito() {
      const c = (window.MapConfig && MapConfig._cache) || {}, tipo = ['nenhum', 'tinta', 'borda'].includes(c.debugEfeito) ? c.debugEfeito : 'borda';
      const cor = /^#[0-9a-f]{6}$/i.test(c.debugEfeitoCor || '') ? c.debugEfeitoCor : '#22c55e';
      const forca = Math.min(1, Math.max(0.05, Number(c.debugEfeitoForca) || 0.35));
      return { tipo, cor, forca, legenda: c.debugLegenda !== false };
    }
    _estiloEfeito(ov) {
      const f = this._cfgEfeito(), rgb = [1, 3, 5].map((i) => parseInt(f.cor.slice(i, i + 2), 16)).join(','), ef = ov.querySelector('.spy-efeito'), lg = ov.querySelector('.spy-legenda');
      if (ef) {
        ef.style.background = f.tipo === 'tinta' ? 'rgba(' + rgb + ',' + (f.forca * 0.42).toFixed(3) + ')' : 'transparent';
        ef.style.boxShadow = f.tipo === 'borda' ? 'inset 0 0 ' + Math.round(30 + 90 * f.forca) + 'px ' + Math.round(4 + 26 * f.forca) + 'px rgba(' + rgb + ',' + Math.min(0.95, 0.35 + f.forca * 0.6).toFixed(2) + ')' : 'none';
        ef.style.border = f.tipo === 'borda' ? '2px solid rgba(' + rgb + ',' + Math.min(1, 0.4 + f.forca * 0.6).toFixed(2) + ')' : 'none';
        ef.dataset.tipo = f.tipo;
      }
      if (lg) lg.style.display = f.legenda ? '' : 'none';
    }
    _montarEfeito(cont) {
      this._removerOverlay(); this._estilo();
      const ov = document.createElement('div'); ov.className = 'spy-oculos spy-efeito-wrap';
      ov.innerHTML = '<div class="spy-efeito"></div><div class="spy-legenda"><span style="color:' + NEON_CSS.agua + '">■ água</span> <span style="color:' + NEON_CSS.eletrica + '">■ elétrica / busway</span> <span style="color:' + NEON_CSS.dados + '">■ rede / dados</span> <span style="color:' + NEON_CSS.hvac + '">■ HVAC</span></div>';
      const cv = window.View3D && View3D._engine && View3D._engine.renderer && View3D._engine.renderer.domElement;
      if (cv && cv.parentElement === cont) cont.insertBefore(ov, cv.nextSibling); else cont.appendChild(ov);
      this._overlay = ov; this._estiloEfeito(ov); ov.style.opacity = '0'; ov.style.transition = 'opacity 260ms ease-out'; requestAnimationFrame(() => { ov.style.opacity = '1'; });
      return ov;
    }
    _removerOverlay() { if (this._overlay) { this._overlay.remove(); this._overlay = null; } }
    _estilo() {
      if (document.getElementById('spy-oculos-css')) return; const st = document.createElement('style'); st.id = 'spy-oculos-css';
      st.textContent = '.spy-oculos{position:absolute;inset:0;pointer-events:none;z-index:2}.spy-efeito{position:absolute;inset:0;pointer-events:none}'
        + '.spy-legenda{position:absolute;left:8px;bottom:34px;color:#e2e8f0;font:600 10.5px/1.2 ui-monospace,monospace;background:rgba(2,6,12,.6);padding:3px 7px;border-radius:4px;white-space:nowrap}';
      document.head.appendChild(st);
    }

    // ── bloqueio de entrada (fase 1) ──
    _instalarBloqueio() {
      if (this._instalado) return; this._instalado = true;
      const barrar = (e) => { if (performance.now() < this._bloqueioAte) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } };
      ['keydown', 'keyup', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click', 'dblclick', 'wheel', 'mousemove', 'pointermove', 'touchstart', 'contextmenu'].forEach((t) => window.addEventListener(t, barrar, { capture: true, passive: false }));
    }
    get bloqueado() { return performance.now() < this._bloqueioAte; }
    _pararTweens() { this._tweens.forEach((t) => { try { t.stop(); } catch (e) { /* ignora */ } }); this._tweens = []; }

    /** Por quadro (EnvironmentTimeSystem.porQuadro): pisca o neon, projeta os rótulos, pega malhas novas, segue a abertura/fechamento do 3D. */
    quadro(dt, view, eng) {
      if (this._eng && this._eng !== eng) { this._restaurar(); if (this._rotulos) { this._rotulos.destruir(); this._rotulos = null; } this._pararOculos3D(); this._removerOverlay(); this.fase = 0; this._eng = null; }
      if (this.ativo && this.fase === 0 && eng && view && view._container) { this._eng = eng; this._ligar(view, eng); return; }
      if (!this.ativo || this.fase < 2) return; this._t += dt; this._tVarre += dt; this._tRot += dt;
      if (this._tVarre > 0.5) { this._tVarre = 0; this._varrer(eng); }
      if (this._tRot > 1.2 && this._rotulos) { this._tRot = 0; this._atualizarRotulos(view); }
      const k = 0.55 + 0.75 * (0.5 + 0.5 * Math.sin(this._t * Math.PI * 2 * 1.1));
      this._clones.forEach((c) => { if (c.userData && c.userData.neon && c.emissive) c.emissiveIntensity = k; });
      if (this._rotulos) this._rotulos.render(eng, view._container);
      if (this._overlay) { this._tEf = (this._tEf || 0) + dt; if (this._tEf > 0.4) { this._tEf = 0; this._estiloEfeito(this._overlay); } }   /* [243ª] efeito segue as Configurações 3D ao vivo */
    }
  }

  const SG = new SpyGlassesDebug();
  window.SpyGlassesDebug = SG; window.SpyGlassesDebugClass = SpyGlassesDebug; window.CSS2DLabelLayer = CSS2DLabelLayer;
  window.toggleSpyGlassesDebug = (isActive) => SG.toggleSpyGlassesDebug(isActive);
  /* isDebugMode do app = InfraDebug (js/core/InfraUI.js) → evento 'infraDebug' */
  window.addEventListener('infraDebug', (e) => SG.toggleSpyGlassesDebug(!!(e && e.detail && e.detail.ativo)));
  /* [221ª] pedido verbatim: "Nas 'configurações 3D', há a seção '🐞 Debug'. Um óculos espião/esportivo deve já estar implementado no app.
   *  Deveria ser feita a animação ao ativar este debug." — o interruptor "Ativar modo Debug" (MapConfig.debugModoAtivo, também ligado pelo
   *  botão 🐞 flutuante do 3D) agora liga/desliga o óculos com a mesma sequência (armação descendo, ajuste de cabeça, raio-X e neon). */
  function ganchoConfig() {
    const MC = window.MapConfig; if (!MC || MC._spyHook || !MC.onChange) return !!(MC && MC._spyHook);
    MC._spyHook = true; let ant = MC._cache ? !!MC._cache.debugModoAtivo : null;
    if (ant === null && MC.get) { try { MC.get().then((c) => { if (ant === null) ant = !!(c && c.debugModoAtivo); }); } catch (e) { /* ignora */ } }
    MC.onChange((c) => {
      try { if (SG._overlay) SG._estiloEfeito(SG._overlay); } catch (e) { /* [243ª] efeito do debug segue a configuração na hora */ }
      const v = !!(c && c.debugModoAtivo);
      if (ant === null) { ant = v; return; }
      if (v === ant) return; ant = v;
      if (v === SG.ativo) return;
      try { SG.toggleSpyGlassesDebug(v); } catch (e) { console.warn('[Óculos espião]', e); }
    });
    return true;
  }
  if (!ganchoConfig()) window.addEventListener('load', ganchoConfig);
  function instalar() { const ETS = window.EnvironmentTimeSystem; if (ETS && ETS.porQuadro && !ETS.porQuadro._spy) { ETS.porQuadro.push((dt, v, eng) => SG.quadro(Math.min(dt || 0.016, 0.1), v, eng)); ETS.porQuadro._spy = true; } }
  instalar(); if (document.readyState !== 'complete') window.addEventListener('load', instalar);
  /* estado salvo: se o óculos estava ligado, o Modo Debug volta ligado (e o óculos entra quando o 3D abrir) */
  Estado.ler('oculos').then((s) => { if (s && s.ativo && window.InfraDebug && !InfraDebug.ativo) { InfraDebug.ativo = true; SG.ativo = true; SG.fase = 0; } });
  SpyGlassesDebug.Estado = Estado;
})();
