/* =====================================================================================================================
 * js/objecttypes/janelas-maximar.js — [228ª] JANELAS MAXIM-AR DE ALUMÍNIO PRETO COM MANIVELA (1 janela e 2 janelas lado a lado).
 *
 * Medidas do usuário (fotos na pasta "janela"):
 *   • altura total 170 cm: parte de baixo (maior) + parte de cima (menor); a de baixo tem 105,5 cm (medida das 2 janelas, usada nas duas).
 *   • 1 janela: 88 cm de largura na parede, 70,5 cm sem a moldura; base a 123,5 cm do chão.
 *   • 2 janelas: abertura de 224 cm na parede, cada janela 107 cm, metal do meio de 6,2 cm; base a 91,7 cm do chão.
 *   • peitoril de pedra de 4 cm de espessura embaixo; a janela fica 12,7 cm para dentro da parede (medido da face).
 *   • as partes de baixo e de cima abrem pela manivela, girando no sentido anti-horário olhando por dentro (maxim-ar: a folha gira no eixo
 *     de cima e a borda de baixo projeta para fora).
 * Interação: E (ou duplo clique) na folha gira a manivela daquela folha (abre/fecha com animação); Propriedades da janela › "Abertura de
 * baixo/de cima (%)"; el.aberta (Scripts / atalho de sempre) abre as duas. Lado de dentro = +z local (onde ficam manivela e peitoril);
 * "Lado de dentro" no painel inverte. JavaScript global, sem dependências.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPOS = {
    maximar_1: { label: 'Alumínio preto — maxim-ar de 2 folhas (baixo + cima) com manivela — 88 × 170 cm, a 123,5 cm do chão', color: '#bfe3ff', frameColor: '#1b1d20', material: 'aba', detalhe: 'maximar1', preset: { largura: 0.88, altura: 1.70, alturaPeitoril: 1.235 } },
    maximar_2: { label: 'Alumínio preto — 2 janelas maxim-ar lado a lado com manivela (montante de 6,2 cm) — 224 × 170 cm, a 91,7 cm do chão', color: '#bfe3ff', frameColor: '#1b1d20', material: 'aba', detalhe: 'maximar2', preset: { largura: 2.24, altura: 1.70, alturaPeitoril: 0.917 } },
  };
  const ANG_MAX = 38 * Math.PI / 180, VOLTAS = 6;   // abertura máxima da folha e voltas da manivela para abrir tudo
  const eh = (el) => !!(el && TIPOS[el.tipo]);
  function registrarTipos() { const W = window.WINDOW_TYPES; if (!W) return false; Object.keys(TIPOS).forEach((k) => { if (!W[k]) W[k] = TIPOS[k]; }); return true; }
  if (!registrarTipos()) document.addEventListener('DOMContentLoaded', registrarTipos);
  const fracao = (el, qual) => { if (el.aberta) return 1; const v = el[qual === 'baixo' ? 'maximarBaixo' : 'maximarCima']; return Math.max(0, Math.min(100, +v || 0)) / 100; };

  function construir(engine, el, mapData) {
    const T = engine.THREE, wf = engine.mode === 'wireframe', cw = 0x78c8ff;
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8);
    const t = TIPOS[el.tipo], W = el.largura || t.preset.largura, H = el.altura || t.preset.altura;
    const baseY = (el.alturaPeitoril != null ? el.alturaPeitoril : t.preset.alturaPeitoril) + pisoY + (el.elevacaoBase || 0);
    const prof = Math.max(0.06, (parede && parede.espessura) || 0.15), dentro = el.ladoDentro === 'tras' ? -1 : 1;
    const corF = el.colorRGB ? ((el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2]) : 0x1b1d20;
    const mat = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.45, metalness: 0.5 }, o || {}));
    const alu = mat(corF), granito = wf ? mat(0) : new T.MeshStandardMaterial({ color: 0x8d8a85, roughness: 0.75, metalness: 0.05, map: texGranito(T) }), cromo = mat(0x9aa0a6, { roughness: 0.3, metalness: 0.85 });
    /* janela recuada 12,7 cm da face de dentro (se a parede for grossa o bastante) */
    const zJ = dentro * Math.max(0, prof / 2 - 0.127 - 0.03), dF = 0.06;
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0);
    const caixa = (w, h, d, x, y, z, m, pai) => { const c = new T.Mesh(new T.BoxGeometry(Math.max(0.001, w), Math.max(0.001, h), Math.max(0.001, d)), m); c.position.set(x, y, z); (pai || raiz).add(c); return c; };
    /* peitoril de pedra de 4 cm: da janela até a face de dentro + 2 cm */
    const zIn = dentro * (prof / 2 + 0.02), zP0 = zJ - dentro * dF / 2;
    caixa(W + 0.06, 0.04, Math.abs(zIn - zP0), 0, -0.02, (zIn + zP0) / 2, granito);
    const n = el.tipo === 'maximar_2' ? 2 : 1, mont = 0.062, bordaExt = n === 2 ? (W - 2 * 1.07 * (W / 2.24) - mont) / 2 : 0;
    const wJ = n === 2 ? (W - 2 * bordaExt - mont) / 2 : W, yT = Math.min(H - 0.2, 1.055 * (H / 1.70));
    const runtime = [];
    for (let i = 0; i < n; i++) {
      const cx = n === 2 ? (i === 0 ? -1 : 1) * (mont / 2 + wJ / 2) : 0;
      /* marco: laterais (na de 1 janela, (88 − 70,5)/2 = 8,75 cm), em cima/embaixo 6 cm, travessa entre as 2 partes */
      const lat = n === 2 ? 0.045 : (W - 0.705 * (W / 0.88)) / 2, eb = 0.06, tr = 0.05;
      caixa(lat, H, dF, cx - wJ / 2 + lat / 2, H / 2, zJ, alu); caixa(lat, H, dF, cx + wJ / 2 - lat / 2, H / 2, zJ, alu);
      caixa(wJ, eb, dF, cx, eb / 2, zJ, alu); caixa(wJ, eb, dF, cx, H - eb / 2, zJ, alu); caixa(wJ, tr, dF, cx, yT, zJ, alu);
      const wi = wJ - 2 * lat + 0.004;
      [['baixo', eb, yT - tr / 2], ['cima', yT + tr / 2, H - eb]].forEach(([qual, y0, y1]) => {
        const hi = y1 - y0 - 0.006, s = 0.035;
        /* folha: grupo com o eixo na borda de cima (maxim-ar) */
        const fol = new T.Group(); fol.position.set(cx, y1 - 0.003, zJ - dentro * 0.008); raiz.add(fol);
        caixa(wi, s, 0.032, 0, -s / 2, 0, alu, fol); caixa(wi, s, 0.032, 0, -hi + s / 2, 0, alu, fol);
        caixa(s, hi, 0.032, -wi / 2 + s / 2, -hi / 2, 0, alu, fol); caixa(s, hi, 0.032, wi / 2 - s / 2, -hi / 2, 0, alu, fol);
        const vid = engine._buildGlassPane ? engine._buildGlassPane(wi - 2 * s, hi - 2 * s) : new T.Mesh(new T.PlaneGeometry(wi - 2 * s, hi - 2 * s), new T.MeshBasicMaterial({ color: 0xbfe2ec, transparent: true, opacity: 0.3 }));
        vid.position.set(0, -hi / 2, 0); fol.add(vid);
        /* braços articulados (projetantes) nas laterais */
        const bracos = [-1, 1].map((sx) => { const b = caixa(0.012, 0.012, 0.22, sx * (wi / 2 - 0.01), -hi * 0.45, 0, cromo); b.visible = false; return b; });
        /* manivela (operador) no lado de dentro: base na travessa/marco de baixo da folha, braço em L que gira em torno do eixo z */
        const yb = y0 - (qual === 'baixo' ? eb / 2 : tr / 2), zc = zJ + dentro * (dF / 2 + 0.012);
        caixa(0.07, 0.035, 0.024, cx - wi * 0.12, yb, zc, alu);
        const man = new T.Group(); man.position.set(cx - wi * 0.12, yb, zc + dentro * 0.018); raiz.add(man);
        caixa(0.012, 0.012, 0.02, 0, 0, 0, cromo, man); caixa(0.07, 0.012, 0.01, 0.035, 0, dentro * 0.01, cromo, man);
        const punho = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.035, 8), alu); punho.rotation.x = Math.PI / 2; punho.position.set(0.068, 0, dentro * 0.028); man.add(punho);
        runtime.push({ qual, fol, man, bracos, hi, dentro, f: fracao(el, qual) });
      });
    }
    if (n === 2) caixa(mont, H, dF, 0, H / 2, zJ, alu);                                      /* metal do meio (6,2 cm) */
    if (bordaExt > 0.001) [-1, 1].forEach((s) => caixa(bordaExt, H, dF, s * (W / 2 - bordaExt / 2), H / 2, zJ, alu));
    engine._group.add(raiz);
    runtime.forEach((r) => pose(r, r.f));
    /* seleção / mira */
    const rotY = raiz.rotation.y, half = { x: W / 2, y: H / 2, z: 0.06 }, posPick = { x: pos.x, y: baseY + H / 2, z: pos.y };
    const pick = { id: el.id, type: 'janela', ref: el, pos: posPick, center: posPick, radius: Math.max(W, H) / 2, obb: { half, rotY } };
    engine.pickables.push(pick);
    raiz.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    runtime.forEach((r) => r.fol.traverse((m) => { if (m.isMesh) m.userData.parte = 'maximar:' + r.qual; }));
    if (!engine._maximarRT) engine._maximarRT = new Map();
    engine._maximarRT.set(el.id, runtime);
  }
  /** Pose da folha (0 fechada … 1 aberta): gira no eixo de cima, a borda de baixo vai para fora; a manivela dá VOLTAS × f voltas (anti-horário visto de dentro). */
  function pose(r, f) {
    r.f = f; r.fol.rotation.x = r.dentro * ANG_MAX * f;
    r.man.rotation.z = r.dentro * f * VOLTAS * 2 * Math.PI;
    r.bracos.forEach((b) => { b.visible = f > 0.02; b.position.z = -r.dentro * Math.sin(ANG_MAX * f) * r.hi * 0.25; });
  }
  function animar(engine, dt) {
    const js = engine.mapData && engine.mapData.janelas, RT = engine._maximarRT; if (!js || !RT || !RT.size) return;
    for (const el of js) {
      const rs = RT.get(el.id); if (!rs) continue;
      rs.forEach((r) => { const alvo = fracao(el, r.qual), d = alvo - r.f; if (Math.abs(d) < 1e-3) return; pose(r, r.f + Math.sign(d) * Math.min(Math.abs(d), 0.45 * Math.max(0, dt || 0.016))); });
    }
  }
  function texGranito(T) {
    if (texGranito._t) return texGranito._t;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#8f8c86'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2600; i++) { const k = Math.random(); g.fillStyle = k < 0.4 ? 'rgba(40,38,36,0.7)' : k < 0.7 ? 'rgba(220,216,208,0.7)' : 'rgba(120,110,100,0.6)'; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 1); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; texGranito._t = t; return t;
  }

  /* ganchos no motor */
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._maximarHook) {
    E.prototype._maximarHook = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind === 'janela' && eh(el) && mapData && !(this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) {
        const antes = this._group ? this._group.children.length : 0;
        try { construir(this, el, mapData); } catch (e) { console.warn('[Janela maxim-ar]', e); return b0.call(this, el, kind, mapData); }
        try { this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
        return;
      }
      return b0.call(this, el, kind, mapData);
    };
    const a0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) { const r = a0 ? a0.call(this, dt) : undefined; try { animar(this, dt); } catch (e) { /* ignora */ } return r; };
  }
  /* E / duplo clique na folha: gira a manivela daquela folha */
  function instalarInteracao() {
    const I = window.Interacao; if (!I || I._maximar) return !!I; I._maximar = true;
    I.registrar({ id: 'maximar', prioridade: 25, alvo(m, view) {
      const pk = m.malha && m.malha.userData.pick, el = pk && pk.type === 'janela' ? pk.ref : null; if (!el || !eh(el)) return null;
      const qual = (m.malha.userData.parte || '').split(':')[1] || 'baixo', campo = qual === 'baixo' ? 'maximarBaixo' : 'maximarCima', aberta = fracao(el, qual) > 0.5;
      return { rotulo: (aberta ? 'fechar' : 'abrir') + ' a parte de ' + qual + ' (girar a manivela)', executar: () => {
        const map = view && view._map, alvo = map && (map.janelas || []).find((j) => j.id === el.id) || el;
        if (alvo.aberta) { alvo.aberta = false; alvo.maximarBaixo = 100; alvo.maximarCima = 100; }
        alvo[campo] = aberta ? 0 : 100; if (el !== alvo) { el[campo] = alvo[campo]; el.aberta = alvo.aberta; el.maximarBaixo = alvo.maximarBaixo; el.maximarCima = alvo.maximarCima; }
        try { if (window.DB && map) DB.saveMap(map); } catch (e) { /* ignora */ }
      } };
    } });
    return true;
  }
  if (!instalarInteracao()) { const iv = setInterval(() => { if (instalarInteracao()) clearInterval(iv); }, 500); }
  /* campos no painel da janela (2D e 3D usam o mesmo painel) */
  function instalarPainel() {
    const MV = window.MapView; if (!MV || typeof MV._openWindowPanel !== 'function' || MV._maximar) return !!(MV && MV._maximar);
    MV._maximar = true;
    const o0 = MV._openWindowPanel;
    MV._openWindowPanel = function (j) {
      const r = o0.apply(this, arguments);
      try {
        const panel = this._panelEl; if (!panel || !j || !eh(j)) return r;
        const tipoSel = panel.querySelector('#janela-tipo, select[id*="tipo"]'), alvo = tipoSel ? tipoSel.closest('label') : panel.querySelector('.map-panel-field');
        const div = document.createElement('div'); div.className = 'map-panel-section maximarPainel';
        div.innerHTML = `<div class="map-panel-section-title">🪟 Maxim-ar (manivela)</div>
          <label class="map-panel-field"><span>Abertura de baixo (%)</span><input type="range" id="mx-baixo" min="0" max="100" step="5" value="${+j.maximarBaixo || 0}" style="flex:1"></label>
          <label class="map-panel-field"><span>Abertura de cima (%)</span><input type="range" id="mx-cima" min="0" max="100" step="5" value="${+j.maximarCima || 0}" style="flex:1"></label>
          <label class="map-panel-field" title="Lado onde ficam a manivela e o peitoril de pedra"><span>Lado de dentro</span><select id="mx-dentro"><option value="frente" ${j.ladoDentro !== 'tras' ? 'selected' : ''}>Frente</option><option value="tras" ${j.ladoDentro === 'tras' ? 'selected' : ''}>Trás</option></select></label>`;
        if (alvo && alvo.parentNode) alvo.parentNode.insertBefore(div, alvo.nextSibling); else panel.appendChild(div);
        const salvar = (patch) => { Object.assign(j, patch); if (patch.maximarBaixo != null || patch.maximarCima != null) j.aberta = false; this._saveMap(); try { const V = window.View3D; if (V && V._map) { const jj = (V._map.janelas || []).find((x) => x.id === j.id); if (jj && jj !== j) Object.assign(jj, patch); if (patch.ladoDentro && V._rebuildScene) V._rebuildScene(); } } catch (e) { /* ignora */ } };
        div.querySelector('#mx-baixo').addEventListener('input', (e) => salvar({ maximarBaixo: +e.target.value }));
        div.querySelector('#mx-cima').addEventListener('input', (e) => salvar({ maximarCima: +e.target.value }));
        div.querySelector('#mx-dentro').addEventListener('change', (e) => salvar({ ladoDentro: e.target.value }));
      } catch (e) { console.warn('[Janela maxim-ar] painel', e); }
      return r;
    };
    return true;
  }
  if (!instalarPainel()) { const iv2 = setInterval(() => { if (instalarPainel()) clearInterval(iv2); }, 500); }
  window.JanelasMaximAr = { TIPOS, construir, animar, pose, ANG_MAX };
})();
