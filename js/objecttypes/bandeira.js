/* js/objecttypes/bandeira.js — [161ª rodada, 05/10/2026] Objeto "Bandeira" com mastro e tecido balançando ao vento (classe ParametricFlag).
 *
 * Pedido (prompt 14): "classe ParametricFlag que gerencie o modelo de uma bandeira presa a um mastro [...] geometria plana subdividida
 * (THREE.PlaneGeometry) [...] ShaderMaterial (ver js/shaders/FlagShader.js) [...] this.isWindEnabled = true; se false pelo painel de
 * propriedades, zere uSpeed [...] se o clima mudar para STORM, aumente frequência e força do balanço [...] salve a configuração do vento de
 * cada bandeira [...] ao remover, geometry.dispose() e material.dispose()".
 *
 * Medidas (Lei 5.700/1971): a bandeira oficial tem 14 módulos de altura × 20 de comprimento (proporção 0,7) e os tamanhos oficiais são em
 * "panos" de 45 cm (tipo 1 = 1 pano = 0,45 m de altura … tipo 7 = 3,15 m). Padrão aqui: 2 panos (0,90 × 1,29 m) num mastro de 6 m.
 * Estampas: Brasil (desenho geométrico pelos módulos da lei: losango a 1,7 M da borda, círculo de raio 3,5 M), cor lisa ou texto (empresa).
 *
 * DADOS: obj.bandeira = { panos, mastro (m), estampa: 'brasil'|'pais'|'lisa'|'texto', pais (ISO, ex. 'pt'), tamanho: 'mesa'|'pano'|'livre', alturaM,
 *        suporte: 'solo'|'mesa'|'parede', cor, corTexto, texto, isWindEnabled }  (salvos com o mapa)
 * [165ª] Bandeiras dos 197 países (js/data/BandeirasPaises.js, na proporção oficial de cada um) e vários tamanhos: de mesa (14 cm de altura, mastro
 *        cromado de 38 cm com base), oficiais em panos de 45 cm (1 a 7), ou altura livre; suporte de chão, de mesa ou de parede (mastro a 45°).
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, FS = () => window.FlagShader;
  const PANO = 0.45;
  const PADRAO = { panos: 2, mastro: 6, estampa: 'brasil', pais: 'br', tamanho: 'pano', alturaM: 1, suporte: 'solo', cor: '#1d4ed8', corTexto: '#ffffff', texto: 'EMPRESA', isWindEnabled: true };
  const MASTRO_PADRAO = { solo: 6, mesa: 0.38, parede: 1.6 };
  const PADRAO_MESA = { tamanho: 'mesa', suporte: 'mesa', mastro: 0.38, estampa: 'brasil' };   // [165ª] objeto "Bandeira de mesa"
  const dados = (o) => Object.assign({}, PADRAO, o && o.tipo === 'bandeira_mesa' ? PADRAO_MESA : {}, (o && o.bandeira) || {});

  /** [165ª] Proporção oficial (altura ÷ comprimento) da estampa. */
  const BP = () => window.BandeirasPaises;
  function proporcao(d) { if (d.estampa === 'pais' && BP()) return BP().proporcao(d.pais); return 14 / 20; }
  /** Altura do pano (m) pelo tamanho escolhido. */
  function alturaPano(d) { if (d.tamanho === 'mesa') return 0.14; if (d.tamanho === 'livre') return Math.max(0.1, Math.min(6, +d.alturaM || 1)); return Math.max(1, Math.min(7, Math.round(+d.panos) || 2)) * PANO; }
  /** Desenha a estampa num canvas (proporção oficial). */
  function estampa(d, aoTrocar) {
    if ((d.estampa === 'brasil' || d.estampa === 'pais') && BP()) return BP().canvas(d.estampa === 'brasil' ? 'br' : d.pais, 1024, aoTrocar);   // [165ª] SVG do Wikimedia Commons por cima quando carregar
    const W = 512, H = Math.round(W * 14 / 20), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = d.cor || '#1d4ed8'; g.fillRect(0, 0, W, H);
    if (d.estampa === 'texto' && d.texto) {
      g.fillStyle = d.corTexto || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = Math.round(H * 0.28); g.font = 'bold ' + fs + 'px sans-serif';
      while (g.measureText(d.texto).width > W * 0.86 && fs > 12) { fs -= 2; g.font = 'bold ' + fs + 'px sans-serif'; }
      g.fillText(d.texto, W / 2, H / 2);
    }
    return cv;
  }

  class ParametricFlag {
    constructor(engine, obj, baseY, wf, cw) {
      this.engine = engine; this.obj = obj; const T = engine.THREE, d = dados(obj);
      this.isWindEnabled = d.isWindEnabled !== false;
      const sup = d.suporte || 'solo', H = alturaPano(d), L = H / proporcao(d), hm = sup === 'solo' ? Math.max(1.5, +d.mastro || 6) : sup === 'mesa' ? Math.max(0.2, Math.min(1, +d.mastro || 0.38)) : Math.max(0.6, Math.min(3, +d.mastro || 1.6));
      this.L = L; this.H = H;
      const g = this.grupo = IT().grupo(engine, obj, baseY), mk = IT().mat(T, wf, cw);
      // mastro: chão = base de concreto + tubo de aço galvanizado Ø 76 mm + esfera; mesa = base cromada pesada + haste Ø 6 mm; parede = suporte + mastro a 45°
      const raiz = new T.Group(); g.add(raiz);
      if (sup === 'mesa') {
        const base = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.018, 24), mk(0xb8bcc4)); base.position.y = 0.009; g.add(base);
        const tubo = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, hm, 8), mk(0xd0d4da)); tubo.position.y = hm / 2; raiz.add(tubo);
        const topo = new T.Mesh(new T.SphereGeometry(0.007, 10, 8), mk(0xd4af37)); topo.position.y = hm + 0.004; raiz.add(topo);
      } else if (sup === 'parede') {
        const chapa = new T.Mesh(new T.BoxGeometry(0.08, 0.14, 0.01), mk(0x8a8f96)); chapa.position.set(0, 0.07, 0.005); g.add(chapa);
        raiz.position.set(0, 0.07, 0.03); raiz.rotation.x = Math.PI / 4;   // mastro inclinado 45° saindo da parede (+z local)
        const tubo = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, hm, 10), mk(0xc8ccd2)); tubo.position.y = hm / 2; raiz.add(tubo);
        const topo = new T.Mesh(new T.SphereGeometry(0.025, 12, 8), mk(0xd4af37)); topo.position.y = hm + 0.02; raiz.add(topo);
      } else {
        const base = new T.Mesh(new T.CylinderGeometry(0.22, 0.26, 0.15, 20), mk(0x9a9ea5)); base.position.y = 0.075; g.add(base);
        const tubo = new T.Mesh(new T.CylinderGeometry(0.032, 0.038, hm, 14), mk(0xc8ccd2)); tubo.position.y = hm / 2; raiz.add(tubo);
        const topo = new T.Mesh(new T.SphereGeometry(0.06, 14, 10), mk(0xd4af37)); topo.position.y = hm + 0.05; raiz.add(topo);
      }
      // tecido
      this.tex = new T.CanvasTexture(estampa(d, () => { if (this.tex && !this._descartada) this.tex.needsUpdate = true; })); if (T.SRGBColorSpace) this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 4;
      const seg = Math.max(6, Math.min(32, Math.round(L * 24))), geo = new T.PlaneGeometry(L, H, seg, Math.max(4, Math.round(seg * H / L))); geo.translate(L / 2, 0, 0);   // x de 0 (mastro) a L (ponta livre)
      this.mat = wf ? mk(0) : FS().material(T, this.tex, L, H);
      const r = sup === 'mesa' ? 0.004 : sup === 'parede' ? 0.014 : 0.04, folga = sup === 'mesa' ? 0.012 : sup === 'parede' ? 0.04 : 0.12;
      this.pano = new T.Mesh(geo, this.mat); this.pano.position.set(r, hm - folga - H / 2, 0); this.pano.frustumCulled = false; raiz.add(this.pano);
      if (sup === 'parede') this.pano.rotation.x = -Math.PI / 4;   // o pano fica na vertical (só o mastro inclina)
      this.pano.userData.flagParte = 'pano';
      this.aplicarVento();
      if (sup === 'mesa') IT().pick(engine, obj, g, Math.max(0.1, L + 0.02), hm + 0.02, 0.1, baseY + (hm + 0.02) / 2); else if (sup === 'parede') IT().pick(engine, obj, g, Math.max(0.3, L), hm * 0.71 + H, hm * 0.71 + 0.05, baseY + (hm * 0.71) / 2 + 0.07); else IT().pick(engine, obj, g, Math.max(0.5, L), hm + 0.1, 0.5, baseY + (hm + 0.1) / 2);
      if (!engine._flags) engine._flags = new Map();
      const ant = engine._flags.get(obj.id); if (ant && ant !== this) ant.dispose();
      engine._flags.set(obj.id, this);
    }
    /** Vento atual do clima → uniforms (com o vento desligado, uSpeed = 0 e a bandeira congela). */
    aplicarVento() { const W = window.WeatherEnvironmentSystem, v = W ? W.atual.vento : 0.4; FS().aplicarVento(this.mat, v, this.isWindEnabled, this.L); }
    setWindEnabled(on) { this.isWindEnabled = !!on; this.aplicarVento(); }
    /** Libera a GPU (pedido do prompt) — chamado quando a malha é refeita ou o objeto some da cena. */
    dispose() {
      if (this._descartada) return; this._descartada = true;
      if (this.pano) { this.pano.geometry.dispose(); if (this.mat && this.mat.dispose) this.mat.dispose(); }
      if (this.tex) this.tex.dispose();
    }
  }

  /** Por passo do relógio (~2×/s): vento do clima em todas as bandeiras; descarta as que saíram da cena. */
  function passo() {
    const eng = window.View3D && View3D._engine; if (!eng || !eng._flags) return;
    eng._flags.forEach((f, id) => { if (!f.grupo.parent) { f.dispose(); eng._flags.delete(id); return; } f.aplicarVento(); });
  }
  if (window.TimeManager) TimeManager.on('onTick', passo);
  if (window.WeatherEnvironmentSystem) WeatherEnvironmentSystem.on(() => setTimeout(passo, 50));

  IT().registrar('bandeira', {
    rotulo: 'Bandeira (mastro)', categoria: 'externa',
    perfil: { w: 0.5, d: 0.5, h: 6, y0: 0, color: 0xc8ccd2 },
    icone: '<path d="M5 22V3"/><path d="M5 4c3-1.5 6 1.5 9 0s4-1 5 0v8c-1-1-2-1.5-5 0s-6-1.5-9 0"/>',
    build(engine, obj, baseY, wf, cw) { return new ParametricFlag(engine, obj, baseY, wf, cw); },
    panelHtml(obj) {
      const d = dados(obj), esc = InfraUI.esc, rat = proporcao(d), sup = d.suporte || 'solo';
      const fmt = (x) => x.toFixed(2).replace('.', ',');
      const paises = BP() ? BP().lista() : [];
      const tams = [['mesa', 'De mesa — ' + fmt(0.14) + ' × ' + fmt(0.14 / rat) + ' m']].concat([1, 2, 3, 4, 5, 6, 7].map((n) => ['p' + n, n + ' pano' + (n > 1 ? 's' : '') + ' — ' + fmt(n * PANO) + ' × ' + fmt(n * PANO / rat) + ' m'])).concat([['livre', 'Altura livre…']]);
      const tamSel = d.tamanho === 'mesa' ? 'mesa' : d.tamanho === 'livre' ? 'livre' : 'p' + (Math.round(+d.panos) || 2);
      return `<div class="map-panel-section"><div class="map-panel-section-title">🏳️ Bandeira</div>
        <label class="map-panel-field"><span>Estampa</span><select id="fl-est">${[['brasil', 'Bandeira do Brasil'], ['pais', 'Bandeira de um país…'], ['lisa', 'Cor lisa'], ['texto', 'Texto (empresa)']].map(([v, r]) => `<option value="${v}"${d.estampa === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
        ${d.estampa === 'pais' ? `<label class="map-panel-field" title="${paises.length} bandeiras nacionais, cada uma na proporção oficial (altura : comprimento)"><span>País</span><select id="fl-pais">${paises.map((p) => `<option value="${p.codigo}"${p.codigo === d.pais ? ' selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>` : ''}
        <label class="map-panel-field" title="Tamanhos oficiais em panos de 45 cm de altura (Lei 5.700/1971); o comprimento segue a proporção oficial da bandeira escolhida."><span>Tamanho</span><select id="fl-tam">${tams.map(([v, r]) => `<option value="${v}"${v === tamSel ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
        ${d.tamanho === 'livre' ? `<label class="map-panel-field"><span>Altura do pano (m)</span><input type="number" id="fl-alt" min="0.1" max="6" step="0.05" value="${d.alturaM}"></label>` : ''}
        <label class="map-panel-field"><span>Suporte</span><select id="fl-sup">${[['solo', 'Mastro de chão'], ['mesa', 'Mastro de mesa (base cromada)'], ['parede', 'Mastro de parede (45°)']].map(([v, r]) => `<option value="${v}"${sup === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
        <label class="map-panel-field"><span>Comprimento do mastro (m)</span><input type="number" id="fl-mastro" min="0.2" max="20" step="${sup === 'mesa' ? 0.02 : 0.5}" value="${+d.mastro && !(sup !== 'solo' && +d.mastro === 6) ? d.mastro : MASTRO_PADRAO[sup]}"></label>
        ${d.estampa === 'lisa' || d.estampa === 'texto' ? `<label class="map-panel-field"><span>Cor do tecido</span><input type="color" id="fl-cor" value="${esc(d.cor)}"></label>` : ''}
        ${d.estampa === 'texto' ? `<label class="map-panel-field"><span>Texto</span><input type="text" id="fl-txt" maxlength="24" value="${esc(d.texto)}"></label><label class="map-panel-field"><span>Cor do texto</span><input type="color" id="fl-ctxt" value="${esc(d.corTexto)}"></label>` : ''}
        <label class="map-panel-field" title="Desligado: o balanço congela na hora (uSpeed = 0 no shader). Com tempestade, o vento fica mais forte."><span>Vento (balanço)</span><input type="checkbox" id="fl-vento" ${d.isWindEnabled !== false ? 'checked' : ''}></label></div>`;
    },
    wirePanel(panel, obj, ctx) {
      const q = (s) => panel.querySelector(s), reabrir = () => { const atual = (ctx && ctx._map && (ctx._map.objects || []).find((o) => o.id === obj.id)) || obj; if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(atual); };
      const grava = (patch, refazer) => { IT().gravar(obj.id, 'bandeira', patch, { refazer: refazer !== false }); };
      q('#fl-tam')?.addEventListener('change', (e) => { const v = e.target.value; grava(v === 'mesa' ? { tamanho: 'mesa', suporte: 'mesa', mastro: MASTRO_PADRAO.mesa } : v === 'livre' ? { tamanho: 'livre' } : { tamanho: 'pano', panos: +v.slice(1) }); setTimeout(reabrir, 60); });
      q('#fl-pais')?.addEventListener('change', (e) => grava({ pais: e.target.value }));
      q('#fl-alt')?.addEventListener('change', (e) => grava({ alturaM: Math.max(0.1, Math.min(6, +e.target.value || 1)) }));
      q('#fl-sup')?.addEventListener('change', (e) => { grava({ suporte: e.target.value, mastro: MASTRO_PADRAO[e.target.value] }); setTimeout(reabrir, 60); });
      q('#fl-mastro')?.addEventListener('change', (e) => grava({ mastro: Math.max(0.2, Math.min(20, +e.target.value || 6)) }));
      q('#fl-est')?.addEventListener('change', (e) => { grava({ estampa: e.target.value }); setTimeout(reabrir, 60); });
      q('#fl-cor')?.addEventListener('change', (e) => grava({ cor: e.target.value }));
      q('#fl-txt')?.addEventListener('change', (e) => grava({ texto: e.target.value }));
      q('#fl-ctxt')?.addEventListener('change', (e) => grava({ corTexto: e.target.value }));
      q('#fl-vento')?.addEventListener('change', (e) => {
        grava({ isWindEnabled: e.target.checked }, false);
        const eng = window.View3D && View3D._engine, f = eng && eng._flags && eng._flags.get(obj.id); if (f) f.setWindEnabled(e.target.checked);
      });
    },
  });
  // [165ª] bandeira de mesa: mesma classe, tamanho de mesa (14 cm) num mastro cromado de 38 cm, a 75 cm do chão (tampo da mesa)
  (function () { const def = ObjectTypes.get('bandeira'); if (!def) return; IT().registrar('bandeira_mesa', { rotulo: 'Bandeira de mesa', categoria: 'escritorio', perfil: { w: 0.24, d: 0.1, h: 0.4, y0: 0.75, color: 0xd0d4da }, icone: '<path d="M9 21h6"/><path d="M12 21V5"/><path d="M12 5h7v6h-7"/>', build(engine, obj, baseY, wf, cw) { return new ParametricFlag(engine, obj, baseY, wf, cw); }, panelHtml: def.panelHtml, wirePanel: def.wirePanel }); })();
  window.ParametricFlag = ParametricFlag;
})();
