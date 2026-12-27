/* js/renderizador-377.js — [377ª rodada, lote 2] PLACA DE VÍDEO, LUZ E SOMBRA DO CENÁRIO, E O QUE FALTAVA DO "PC COM 4 GB" (window.Renderizador377)
 *
 * Pedidos (verbatim): "Certifique-se de que há a opção de usar a configuração 'powerPreference: "low-power"', pois ajuda o navegador a evitar pipelines
 * pesados que sobrecarregam o sistema integrado." · "Certifique-se de que há no renderizador a possibilidade e usar texturas com sombras já pintadas (baked) ou
 * apenas iluminação ambiente/direcional simples sem cálculo de sombra." · "Dê uma olhada no arquivo e verifique se isso já está implementado e configurável,
 * verifique se aplica-se ao projeto: 'otimizar PC com 4GB de RAM.md' […]. Sobre o raycaster, deve ser possível configurar, nas 'configurações 3D', a distância
 * ou se pega tudo, independente de distância. Aplique as melhores definições para o renderizador 3D."
 *
 *  • gl377 { energia, precisao }: opções que o navegador só aceita ao CRIAR o contexto (engine3d.js lê aqui). Valem ao recarregar a página.
 *  • sombra377 { modo: 'real' | 'assada' | 'pintada' | 'sem', filtro: 'suave' | 'media' | 'simples' }.
 *      assada: o mapa de sombra do Sol é desenhado UMA vez e guardado; só é refeito quando o cenário ou a hora mudam, quando algo é aberto ou movido, ou
 *      quando a câmera sai da área coberta. Entre uma vez e outra, a cena não é desenhada de novo do ponto de vista do Sol (era metade das chamadas).
 *      pintada: a silhueta dos objetos, achatada na direção do Sol, é pintada numa TEXTURA (2048², desfocada para 1024²) e essa textura vai no chão. O mapa de
 *      sombra fica desligado: nenhum material calcula sombra, só há um plano a mais. Sombra só no chão do térreo; parede e móvel não a recebem.
 *      sem: luz ambiente + a direcional do Sol, sem mapa de sombra nenhum e com as luminárias só na cor.
 *  • raioDist377 (js/raio-375.js): alcance da mira, em metros; 0 = pega tudo.
 *  • A lista "⚡ Otimizações" ganhou a parte do PC com pouca memória e sem placa de vídeo: cada recomendação do arquivo, como está agora e o botão.
 * Nota de pesquisa: assets/pesquisas/renderizador-pc-fraco-278.md. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Renderizador377) return;
  const C = () => (window.MapConfig && MapConfig._cache) || {}, esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[k]));
  const ENERGIA = [['auto', 'Automática (econômica sem placa de vídeo; forte com placa)'], ['low-power', 'Econômica: low-power (placa integrada, menos memória e calor)'], ['high-performance', 'Forte: high-performance (placa dedicada, se houver)'], ['default', 'O navegador decide']];
  const gl = () => Object.assign({ energia: 'auto', precisao: 'highp' }, C().gl377 || {}), sb = () => Object.assign({ modo: null, filtro: 'suave' }, C().sombra377 || {});
  const software = () => { try { return !!(window.PerfilGrafico375 && PerfilGrafico375.software()); } catch (e) { return false; } };
  /** opções do WebGLRenderer pedidas nas configurações; junta às que o motor já passa */
  function opcoes(o) { const g = gl(), e = g.energia === 'auto' ? (software() || (navigator.deviceMemory && navigator.deviceMemory <= 4) ? 'low-power' : 'high-performance') : g.energia; return Object.assign({}, o, { powerPreference: e, stencil: false }, g.precisao === 'mediump' ? { precision: 'mediump' } : {}); }
  const contexto = () => { try { const E = window.View3D && View3D._engine, R = (E && E.renderer) || (window.Engine3D && Engine3D._sharedRenderer); return R ? { e: R.getContext().getContextAttributes().powerPreference, p: R.capabilities.precision } : null; } catch (e) { return null; } };

  // ─────────────── luz e sombra ───────────────
  const modo = () => { const c = C(), s = sb(); return c.sombras3D === 'desligadas' ? (s.modo === 'pintada' ? 'pintada' : 'sem') : s.modo === 'assada' ? 'assada' : 'real'; };
  function patchDe(m) {
    const s = sb(), c = C(), n = { sombra377: Object.assign({}, s, { modo: m }) };
    if (m === 'sem') { n.sombra377.antes = { sombras3D: c.sombras3D && c.sombras3D !== 'desligadas' ? c.sombras3D : 'media', modoLuminarias3D: c.modoLuminarias3D || null }; n.sombras3D = 'desligadas'; n.modoLuminarias3D = 'leve'; }
    else if (m === 'pintada') { n.sombra377.antes = { sombras3D: c.sombras3D && c.sombras3D !== 'desligadas' ? c.sombras3D : 'media', modoLuminarias3D: null }; n.sombras3D = 'desligadas'; }
    else { const a = s.antes || {}; if (c.sombras3D === 'desligadas') n.sombras3D = a.sombras3D || 'media'; if (s.modo === 'sem' && a.modoLuminarias3D) n.modoLuminarias3D = a.modoLuminarias3D; }
    return n;
  }
  let mexe = 0; ['keydown', 'pointerup'].forEach((t) => document.addEventListener(t, () => { mexe = performance.now() + 2600; }, true));   /* porta, gaveta, objeto arrastado: refaz enquanto dura o movimento */
  function instalar() {
    const E = window.Engine3D && Engine3D.prototype; if (!E || !E._decidirSombra || !E._aplicarSombras || !E._updateSombraFollow) return false; if (E._r377) return true; E._r377 = true;
    const a0 = E._aplicarSombras; E._aplicarSombras = function () {
      const r = a0.apply(this, arguments), R = this.renderer, T = this.THREE; if (!R || !this._dirLight) return r; const f = sb().filtro, tp = f === 'simples' ? T.BasicShadowMap : f === 'media' ? T.PCFShadowMap : T.PCFSoftShadowMap;
      if (R.shadowMap._t377 !== tp) { const troca = R.shadowMap._t377 !== undefined; R.shadowMap._t377 = tp; if (troca && this.scene) this.scene.traverse((n) => { if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach((m) => { m.needsUpdate = true; }); }); } R.shadowMap.type = tp;
      if (sb().modo === 'assada' && this._sombrasAtivas()) { const dl = this._dirLight, t = Math.max(2048, dl.shadow.mapSize.x); if (dl.shadow.mapSize.x !== t) { dl.shadow.mapSize.set(t, t); if (dl.shadow.map) { dl.shadow.map.dispose(); dl.shadow.map = null; } } } this._as377 = null; return r;
    };
    const f0 = E._updateSombraFollow; E._updateSombraFollow = function () {
      if (sb().modo !== 'assada' || !this._dirLight || !this._dirLight.castShadow) { if (this._as377) { this._as377 = null; const c = this._dirLight && this._dirLight.shadow.camera; if (c) c.right = -1; } return f0.apply(this, arguments); }
      const c = this.camera3 && this.camera3.position, s = this._sunDir; if (!c || !s) return; const RA = 45, t = performance.now(), g = this._group ? this._group.children.length : 0, k = this._as377;
      const longe = !k || Math.hypot(c.x - k.x, c.z - k.z) > RA * 0.45, sol = !k || s.x * k.sx + s.y * k.sy + s.z * k.sz < 0.9990 /* 2,5° */, cena = !k || k.g !== g || this._sombraForcar, vivo = t < mexe; if (!(longe || sol || cena || vivo) || (k && !longe && t - k.t < (vivo ? 350 : 900))) return;
      const dl = this._dirLight, cam = dl.shadow.camera; if (cam.right !== RA) { cam.left = -RA; cam.right = RA; cam.top = RA; cam.bottom = -RA; cam.near = 1; cam.far = 150; cam.updateProjectionMatrix(); }
      const x = longe ? c.x : k.x, z = longe ? c.z : k.z; dl.target.position.set(x, 0, z); dl.target.updateMatrixWorld(); dl.position.set(x + s.x * 60, s.y * 60, z + s.z * 60); this._as377 = { x, z, sx: s.x, sy: s.y, sz: s.z, g, t, pede: true, n: k ? k.n + 1 : 1 }; est.assadas++;
    };
    const d0 = E._decidirSombra; E._decidirSombra = function () {
      try { pintar(this); } catch (e) { if (!est.erro) { est.erro = String(e); console.warn('[sombra pintada]', e); } }
      if (sb().modo !== 'assada' || !this._as377) return d0.apply(this, arguments); const R = this.renderer; if (!R || !R.shadowMap || !R.shadowMap.enabled) return false; const p = this._as377.pede; this._as377.pede = false; this._sombraForcar = false; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = p; return true;
    }; return true;
  }
  /* ── sombra pintada numa textura ── */
  const RP = 40, objDe = (t) => { const u = t.userData || {}; return u.odObjId || (u.pick && u.pick.type === 'object' ? u.pick.id : null) || (u.lod351 && u.lod351.id) || null; };
  function pintar(eng) {
    const quer = modo() === 'pintada' && window.View3D && View3D._engine === eng && !eng._eye0, P = eng._pint377; if (!quer) { if (P && P.malha.parent) P.malha.parent.remove(P.malha); return; }
    const T = eng.THREE, R = eng.renderer, c = eng.camera3 && eng.camera3.position, s = eng._sunDir, dl = eng._dirLight, G = eng._group; if (!T || !R || !c || !s || !G || !eng._ready) return; const t = performance.now(), g = G.children.length;
    const longe = !P || Math.hypot(c.x - P.x, c.z - P.z) > RP * 0.45, sol = P && s.x * P.sx + s.y * P.sy + s.z * P.sz < 0.9990, cena = P && P.g !== g, vivo = t < mexe; if (P && P.malha.parent !== eng.scene) eng.scene.add(P.malha); if (P && !longe && (!(sol || cena || vivo) || t - P.t < (vivo ? 700 : 1200))) return;
    const p = P || (eng._pint377 = novaPintura(T)), x = longe ? c.x : P.x, z = longe ? c.z : P.z, sy = Math.max(0.35, Math.abs(s.y)), kx = s.x / sy, kz = s.z / sy; Object.assign(p, { x, z, sx: s.x, sy: s.y, sz: s.z, g, t });
    const cx = new T.Scene(), bx = new T.Box3(), v = new T.Vector3(), lim = 0.04; let n = 0;
    G.children.forEach((top) => {
      if (!objDe(top) || (!top.visible && !top.userData.assadorUiFora && !top.userData.comp354Fora && !top.userData.superficieFora)) return; v.setFromMatrixPosition(top.matrixWorld); if (Math.abs(v.x - x) > RP + 15 || Math.abs(v.z - z) > RP + 15) return; if (top.userData.assadorUiFora) top.updateMatrixWorld(true);
      const ve = (m) => { if (m !== top && m.visible === false) return; if (m.isMesh && !m.isSkinnedMesh && m.geometry && m.geometry.attributes.position) { const k = Array.isArray(m.material) ? m.material[0] : m.material, geo = m.geometry; if (k && k.visible !== false && !(k.transparent && (k.opacity < 0.6 || k.isMeshBasicMaterial)) && !(m.userData && (m.userData.fantasma365 || m.userData.semColisao === 'hitbox'))) {
          if (!geo.boundingBox) geo.computeBoundingBox(); if (m.isInstancedMesh) { const q = new T.InstancedMesh(geo, p.preto, 0); q.instanceMatrix = m.instanceMatrix; q.count = m.count; q.frustumCulled = false; q.matrixAutoUpdate = false; q.matrixWorldAutoUpdate = false; q.matrixWorld.copy(m.matrixWorld); cx.add(q); n++; } else { bx.copy(geo.boundingBox).applyMatrix4(m.matrixWorld);
            if (bx.max.y > 0.05 && bx.min.y < 2.1 && Math.max(bx.max.x - bx.min.x, bx.max.y - bx.min.y, bx.max.z - bx.min.z) > lim * 2) { const q = new T.Mesh(geo, p.preto); q.frustumCulled = false; q.matrixAutoUpdate = false; q.matrixWorldAutoUpdate = false; q.matrixWorld.copy(m.matrixWorld); cx.add(q); n++; } } } } for (let i = 0; i < m.children.length; i++) ve(m.children[i]); };
      ve(top);
    });
    const I = 1 / RP; p.cam.projectionMatrix.set(I, -kx * I, 0, -x * I, 0, -kz * I, I, -z * I, 0, 1 / 500, 0, 0, 0, 0, 0, 1); p.cam.projectionMatrixInverse.copy(p.cam.projectionMatrix).invert(); cx.matrixWorldAutoUpdate = false;
    const rt = R.getRenderTarget(), cc = R.getClearColor(new T.Color()), ca = R.getClearAlpha(), ac = R.autoClear, tm = R.toneMapping, sh = R.shadowMap.enabled, xr = R.xr.enabled; try {
      R.autoClear = true; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = false; R.xr.enabled = false; R.setClearColor(0x000000, 1); R.setRenderTarget(p.a); R.render(cx, p.cam); p.des.uniforms.passo.value.set(1 / 1024, 0); R.setRenderTarget(p.m); p.des.uniforms.t.value = p.a.texture; R.render(p.tela, p.camT); p.des.uniforms.passo.value.set(0, 1 / 1024); p.des.uniforms.t.value = p.m.texture; R.setRenderTarget(p.b); R.render(p.tela, p.camT);
    } finally { R.setRenderTarget(rt); R.setClearColor(cc, ca); R.autoClear = ac; R.toneMapping = tm; R.shadowMap.enabled = sh; R.xr.enabled = xr; }
    p.malha.position.set(x, 0.021, z); p.malha.updateMatrix(); p.malha.updateMatrixWorld(true); p.malha.material.opacity = 0.42 * Math.max(0.25, Math.min(1, dl ? dl.intensity / 0.9 : 1)); if (p.malha.parent !== eng.scene) eng.scene.add(p.malha); est.pintadas++; est.malhas = n; est.ms = Math.round(performance.now() - t);
  }
  function novaPintura(T) {
    const op = { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, a = new T.WebGLRenderTarget(2048, 2048, op), m = new T.WebGLRenderTarget(1024, 1024, op), b = new T.WebGLRenderTarget(1024, 1024, op);
    const des = new T.ShaderMaterial({ uniforms: { t: { value: null }, passo: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; uniform vec2 passo; varying vec2 u; void main(){ vec4 c = texture2D(t, u) * 0.4; c += (texture2D(t, u + passo * 1.2) + texture2D(t, u - passo * 1.2)) * 0.22; c += (texture2D(t, u + passo * 2.6) + texture2D(t, u - passo * 2.6)) * 0.08; float d = max(abs(u.x - 0.5), abs(u.y - 0.5)); gl_FragColor = vec4(c.rgb * (1.0 - smoothstep(0.44, 0.497, d)), 1.0); }', depthTest: false, depthWrite: false });
    const tela = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2, 2), des); q.frustumCulled = false; tela.add(q);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-RP, 0, -RP, RP, 0, -RP, RP, 0, RP, -RP, 0, RP], 3)); geo.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 2, 1, 0, 3, 2]);
    const malha = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x000000, alphaMap: b.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); malha.name = 'sombraPintada377'; malha.raycast = () => {}; malha.matrixAutoUpdate = false; malha.renderOrder = -1; malha.userData = { semPick: true, semAssar: true, semColisao: true, semOrcamento: true, semShader293: true, orcamento373Fora: true, semLod372: true };
    return { a, m, b, des, tela, malha, preto: new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, fog: false, toneMapped: false }), cam: new T.Camera(), camT: new T.Camera(), x: 0, z: 0 };
  }
  const est = { assadas: 0, pintadas: 0 }; let nT = 0; const iv = setInterval(() => { if (instalar() || ++nT > 200) clearInterval(iv); }, 200); instalar();

  // ─────────────── Configurações 3D ───────────────
  const op = (L, v) => L.map(([a, t]) => '<option value="' + a + '"' + (a === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
  const MODOS = [['real', 'Sombra em tempo real (refeita enquanto o cenário é desenhado)'], ['assada', 'Sombra assada (calculada uma vez e guardada)'], ['pintada', 'Sombra já pintada na textura do chão (sem cálculo por pixel)'], ['sem', 'Só luz ambiente e a do Sol, sem calcular sombra (mais fps)']], FIL = [['suave', 'Suave (9 leituras por pixel)'], ['media', 'Média (4 leituras)'], ['simples', 'Simples, borda serrilhada (1 leitura)']];
  function html() {
    const g = gl(), m = modo(), x = contexto(), pend = x && x.e && x.e !== opcoes({}).powerPreference;
    return '<h4>🔋 Placa de vídeo, luz e sombra</h4>'
      + '<label class="field"><span class="lbl">Luz e sombra do cenário</span><select data-r7="sombra">' + op(MODOS, m) + '</select><span class="d" style="font-size:12px;opacity:.75;line-height:1.4">' + (m === 'pintada' ? 'A sombra dos objetos vira uma imagem no chão do térreo, refeita só quando algo muda ou quando você anda mais de 18 m. Paredes e móveis não recebem sombra. Para pintar também as paredes, use 🧱 Compilar cenário com a Ultraotimização.' : m === 'assada' ? 'Refeita só quando algo muda: um objeto, uma porta aberta, a hora (a cada 2,5° do Sol) ou quando você anda mais de 20 m. O tamanho e a nitidez ficam em “Sombras”.' : m === 'sem' ? 'As luminárias ficam só na cor. Nenhum mapa de sombra é calculado.' : 'A cena é desenhada também do ponto de vista do Sol.') + '</span></label>'
      + '<label class="field" style="margin-top:8px' + (m === 'sem' || m === 'pintada' ? ';opacity:.45' : '') + '"><span class="lbl">Borda da sombra</span><select data-r7="filtro"' + (m === 'sem' || m === 'pintada' ? ' disabled' : '') + '>' + op(FIL, sb().filtro) + '</select></label>'
      + '<label class="field" style="margin-top:10px" title="É o powerPreference do WebGL. Só faz diferença em aparelho com duas placas de vídeo; sem placa, evita que o navegador reserve recursos à toa."><span class="lbl">Qual placa de vídeo usar</span><select data-r7="energia">' + op(ENERGIA, g.energia) + '</select></label>'
      + '<label class="field" style="margin-top:8px" title="Com 16 bits, alguns celulares calculam mais rápido. Em computador costuma não mudar nada. Em mapa muito grande as texturas podem tremer."><span class="lbl">Precisão das contas da placa</span><select data-r7="precisao">' + op([['highp', 'Total (padrão)'], ['mediump', 'Média (celulares antigos)']], g.precisao) + '</select></label>'
      + '<div class="d" style="margin-top:4px;font-size:12px;opacity:.85;line-height:1.5">Agora em uso: ' + (x ? esc((ENERGIA.find((e) => e[0] === x.e) || [0, x.e || 'não informado'])[1]) + '; precisão ' + (x.p === 'highp' ? 'total' : 'média') : 'o 3D ainda não foi aberto') + '.' + (pend || (x && x.p !== g.precisao) ? ' <button type="button" class="btn secondary sm" data-r7="recarregar">Recarregar para trocar</button>' : '') + '</div>'
      + '<div style="margin-top:8px"><button type="button" class="btn secondary sm" data-r7="lista" title="Cada recomendação para computador com pouca memória e sem placa de vídeo, como está agora e o botão de aplicar">⚡ PC com 4 GB: o que já está aplicado</button></div>';
  }
  function secao() {
    const sel = document.getElementById('mc-sombras3d'), ref = sel && sel.closest('.mapconfig-section'); if (!ref) return; let d = document.getElementById('mc-render377'); const k = JSON.stringify([C().gl377, C().sombra377, C().sombras3D, contexto()]); if (d) { if (d._k !== k && !(document.activeElement && d.contains(document.activeElement) && document.activeElement.tagName === 'SELECT')) { d._k = k; d.innerHTML = html(); } return; }
    d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-render377'; d._k = k; d.innerHTML = html(); ref.parentNode.insertBefore(d, ref.nextSibling);
    d.addEventListener('change', async (e) => { const r = e.target.dataset.r7, v = e.target.value; if (!r) return; if (r === 'sombra') await MapConfig.set(patchDe(v)); else if (r === 'filtro') await MapConfig.set({ sombra377: Object.assign({}, C().sombra377, { filtro: v }) }); else await MapConfig.set({ gl377: Object.assign({}, C().gl377, { [r]: v }) }); e.target.blur(); const s = document.getElementById('mc-sombras3d'); if (s && C().sombras3D) s.value = C().sombras3D; aplicarJa(); });
    d.addEventListener('click', (e) => { const b = e.target.closest('button[data-r7]'); if (!b) return; e.preventDefault(); if (b.dataset.r7 === 'recarregar') location.reload(); else if (window.ModoVisualizacao337) ModoVisualizacao337.abrirLista('pc4'); });
  }
  function aplicarJa() { try { const E = window.View3D && View3D._engine; if (E && E._aplicarSombras) { if (E.setConfig) E.setConfig(Object.assign({}, C())); E._aplicarSombras(); } } catch (e) { /* 3D fechado */ } }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 700);

  // ─────────────── as recomendações do arquivo, uma a uma ───────────────
  function itens() {
    const c = C(), it = (id, rot, feito, det, patch) => ({ id: 'pc4_' + id, rot, feito: !!feito, det, patch }), rc = c.resolucaoCustom3D, px = +c.pixelRatio350 || 1, sup = (c.superficie375 || {}).modo || 'padrao', lg = c.longe375 || {}, ri = c.ritmo375 || {}, g = gl(), rd = window.Raio375 && Raio375.distancia ? Raio375.distancia() : 0;
    return [
      it('pr', 'Um pixel desenhado por pixel da tela, ou menos (pixelRatio)', px <= 1, 'Sem placa de vídeo, o tempo do quadro é quase todo pintar pixels.', { pixelRatio350: 1 }),
      it('res', 'Imagem do 3D em até 800 × 500', (rc && rc.w > 0 ? rc.w * rc.h <= 420000 : c.resolucao3D === 'baixa') /* [378ª] a personalizada vale mesmo com "Automática" gravada por baixo */, 'Metade dos pixels, perto de metade do tempo do quadro.', { resolucao3D: 'custom', resolucaoCustom3D: { w: 800, h: 500, fit: 'caber' } }),
      it('aa', 'Sem suavização de bordas (antialias)', c.antialiasing3D === false, 'Vale ao reabrir o Ver em 3D.', { antialiasing3D: false }),
      it('low', 'Placa de vídeo no modo econômico (low-power)', opcoes({}).powerPreference === 'low-power', 'Vale ao recarregar a página.', { gl377: Object.assign({}, g, { energia: 'low-power' }) }),
      it('som', 'Sem sombra em tempo real', modo() !== 'real', 'Só ambiente e Sol, sombra pintada na textura do chão ou sombra assada: em 🔋 Placa de vídeo, luz e sombra.', patchDe('sem')),
      it('luz', 'Uma luz ambiente e uma direcional', c.modoLuminarias3D === 'leve', 'Cada luminária acesa entra na conta de cada pixel.', { modoLuminarias3D: 'leve' }),
      it('mat', 'Material leve no cenário (Lambert ou Basic)', c.shadersCenario && c.shadersCenario !== 'completo', '', { shadersCenario: 'simples' }),
      it('jun', 'Malhas paradas juntas num buffer só', sup !== 'padrao' || !!(window.CelulaUnica378 && CelulaUnica378.prevista(window.View3D && View3D._engine)), 'Célula única: o cenário cai para poucas chamadas de desenho, com níveis de detalhe e sem desenhar o que está escondido.', { superficie375: Object.assign({}, c.superficie375, { modo: 'padrao' }), celula378: Object.assign({}, c.celula378, { modo: 'ligada' }) }),   /* [379ª] era "Somente cores", que hoje perde da célula única */
      it('tex', 'Texturas sem mipmaps nem anisotropia', ri.filtro === 'rapido' || c.semTexturas3D === true, 'Com “Somente cores” as texturas do cenário nem são lidas.', { ritmo375: Object.assign({}, ri, { filtro: 'rapido' }) }),
      it('fps', 'Quadros limitados a 30 por segundo', +c.fpsLimite > 0 && +c.fpsLimite <= 30, 'Dá folga ao processador, que faz o papel da placa de vídeo.', { fpsLimite: 30 }),
      it('far', 'Fim da câmera em até 60 m', +c.cameraZFar <= 60 && +c.renderDistance <= 60, 'O que passa disso não entra no quadro.', { cameraZFar: 60, renderDistance: 60 }),
      it('longe', 'Objetos longe viram caixas simples', lg.modo === 'caixas' || lg.modo === 'impostores', 'A partir de 20 m.', { longe375: { modo: 'caixas', dist: 20 } }),
      it('lobj', 'Limite de triângulos também por objeto', !!(c.limiteObjeto378 && c.limiteObjeto378.ativo), 'O objeto muito detalhado (até 140 mil triângulos) é montado simplificado, com a mesma forma, em vez de gastar sozinho o limite do quadro.', { limiteObjeto378: Object.assign({ tri: 12000 }, c.limiteObjeto378, { ativo: true }) }),
      it('peq', 'Objetos pequenos só de perto', +c.lodObjetosPequenos3D > 0 && +c.lodObjetosPequenos3D <= 15, 'Xícara, caneta e outros miúdos nem entram no quadro a mais de 15 m.', { lodObjetosPequenos3D: 15 }),
      it('chunk', 'Cenário dividido em blocos: detalhe só perto', c.objetoRenderModo === 'chunk' && c.chunksAtivos !== false, '', { objetoRenderModo: 'chunk', chunksAtivos: true }),
      it('raio', 'Mira só até 15 m (raycaster)', (c.raio375 || {}).modo === 'desligado' || (rd > 0 && rd <= 15), 'Objetos mais longe nem entram na conta. Em Configurações 3D › Raycasting dá para pôr outra distância ou pegar tudo.', { raioDist377: 15 }),
      it('scr', 'Scripts dos objetos 10 a 20 vezes por segundo', +ri.scripts > 0 && +ri.scripts <= 20, 'O dt vem somado: a velocidade das coisas não muda.', { ritmo375: Object.assign({}, ri, { scripts: 10 }) }),
      it('st', 'Sem stencil buffer; matrizes do que está parado congeladas; malhas e texturas soltas ao sair da cena', true, 'O app já faz sempre. O canvas com transparência continua: é ele que junta o 3D com a tela.', null),
      it('dem', 'Desenhar só quando algo muda', !!(window.ModoVisualizacao337 && ModoVisualizacao337.ativo && ModoVisualizacao337.ativo()), 'É o Modo só visualização: com a câmera parada, 5 quadros por segundo.', null),
    ];
  }
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  /** aplica o que falta, de uma vez, guardando o que havia (o botão "Voltar" devolve) */
  async function aplicarTodas() {
    const n = {}, antes = {}; itens().filter((x) => !x.feito && x.patch).forEach((x) => Object.keys(x.patch).forEach((k) => { const v = x.patch[k]; n[k] = obj(v) && obj(n[k]) ? Object.assign({}, n[k], Object.keys(v).reduce((o, q) => { if (JSON.stringify(v[q]) !== JSON.stringify((C()[k] || {})[q])) o[q] = v[q]; return o; }, {})) : v; }));
    if (!Object.keys(n).length) return 0; Object.keys(n).forEach((k) => { antes[k] = C()[k] === undefined ? null : C()[k]; });
    await MapConfig.set(Object.assign({}, n, { pc4antes377: Object.assign(antes, C().pc4antes377 || {}) })); aplicarJa(); return Object.keys(n).length;
  }
  async function voltarTodas() { const a = C().pc4antes377; if (!a) return false; await MapConfig.set(Object.assign({}, a, { pc4antes377: null })); aplicarJa(); return true; }
  window.Renderizador377 = { aplicarTodas, voltarTodas, opcoes, modo, patchDe, itens, est, contexto, aplicarJa, gl, sb };
})();
