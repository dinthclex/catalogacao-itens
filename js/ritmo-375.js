/* =====================================================================================================================
 * js/ritmo-375.js — [375ª C] RITMO DO QUE NÃO É DESENHO (scripts e painel de informações) E FILTRO DAS TEXTURAS (window.Ritmo375)
 *
 * Pedido (verbatim, prompt-IA melhoria de fps): "Execute scripts de ambiente, verificações de proximidade e atualizações de setorização em um
 * intervalo fixo (ex: a cada 100ms / 10 Hz no modo Compatibilidade)"; "Atualize o texto/HTML das estatísticas de diagnóstico na tela [...] no máximo
 * 2 vezes por segundo"; "Desative generateMipmaps = false, defina minFilter = THREE.LinearFilter e anisotropy = 1 nas texturas quando o modo leve
 * estiver ativo".
 *
 * COMO FUNCIONA
 *   • Scripts: cada componente Script acumula o tempo e recebe Update(dt) com o dt somado quando dá a hora — a velocidade das animações não muda,
 *     só a quantidade de passos. Start() continua no primeiro quadro.
 *   • Informações na tela (F8): o texto é refeito no máximo a cada `info` ms (view3d.js pergunta a este módulo).
 *   • Filtro: a anisotropia é limitada na consulta que o three.js faz ao enviar a textura; sem mipmaps, cada textura guarda como era e volta.
 * Chave: MapConfig.ritmo375 = { scripts: 0 | 30 | 20 | 10 (vezes por segundo; 0 = todo quadro), info: ms, filtro: 'original' | '4' | '2' | '1' | 'rapido' }.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Ritmo375) return;
  const PADRAO = { scripts: 0, info: 250, filtro: 'original' };
  const cfg = () => Object.assign({}, PADRAO, ((window.MapConfig && MapConfig._cache) || {}).ritmo375 || {});
  const est = { rodados: 0, poupados: 0, texturas: 0 };

  /* ───────── scripts ───────── */
  const ac = new WeakMap(), ini = new WeakSet();
  function scripts() {
    const C = window.Components; if (!C || !C.tickEntity) return false; if (C._ritmo375) return true; C._ritmo375 = true; const t0 = C.tickEntity;
    C.tickEntity = function (ent, ctx, dt) {
      const hz = +cfg().scripts || 0, L = ent && ent.components; if (!hz || !L || !L.length || !ini.has(ent)) { if (L && L.length) ini.add(ent); ac.delete(ent || C); return t0.call(this, ent, ctx, dt); }
      const s = (ac.get(ent) || 0) + (+dt || 0); if (s < 1 / hz) { ac.set(ent, s); est.poupados++; return undefined; }
      ac.set(ent, 0); est.rodados++; return t0.call(this, ent, ctx, s);
    };
    return true;
  }
  /* ───────── texturas ───────── */
  const MAPAS = ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'aoMap', 'metalnessMap'], orig = new WeakMap();
  /* [379ª] "continue com os testes que faltavam e novos testes que possam surgir" — CAUSA MEDIDA no 8º andar da torre: para trocar só o FILTRO, cada imagem da cena era mandada de novo para
     a placa (needsUpdate). No desenho por software isso é copiar todas elas; e quem vigia "o desenho mudou?" (malha única, célula única) via 135 quadros e placas "redesenhados" e
     passava a desenhá-los um a um, para sempre. O filtro é só um parâmetro da textura: agora ele muda direto na placa. A imagem só é enviada de novo quando tinha ido sem os níveis
     menores e agora precisa deles; aí a troca fica anotada (_filtros379), para ninguém tomar o reenvio por desenho novo. */
  const GLF = { 1003: 9728, 1004: 9984, 1005: 9986, 1006: 9729, 1007: 9985, 1008: 9987 };
  function filtrar(R, t, temNiveis) {
    const q = R.properties.get(t); if (!q.__webglTexture || q.__version !== t.version) return;   /* ainda não foi (ou vai de novo): já segue com o filtro novo */
    const usa = t.minFilter !== 1003 && t.minFilter !== 1006, gl = R.getContext(), x = R.extensions && R.extensions.get('EXT_texture_filter_anisotropic');
    if (usa && !temNiveis || !R.state || t.isCubeTexture || t.isData3DTexture || t.isDataArrayTexture) { t.needsUpdate = true; t._filtros379 = (t._filtros379 || 0) + 1; if (t.source) t.source._filtros379 = (t.source._filtros379 || 0) + 1; est.reenviadas = (est.reenviadas || 0) + 1; return; }
    R.state.bindTexture(gl.TEXTURE_2D, q.__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, GLF[t.minFilter] || 9729);
    if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, usa ? Math.max(1, Math.min(t.anisotropy || 1, R.capabilities.getMaxAnisotropy())) : 1);
  }
  let ult = 'original', engU = null;
  function texturas() {
    const E = window.View3D && View3D._engine, R = E && E.renderer; if (!E || !E._ready || !R || !R.capabilities) return; const f = cfg().filtro, T = window.THREE || E.THREE;
    const cap = R.capabilities; if (!cap._ritmo375) { cap._ritmo375 = cap.getMaxAnisotropy; cap.getMaxAnisotropy = function () { const m = cap._ritmo375(), k = cfg().filtro, lim = k === 'rapido' ? 1 : +k || m; return View3D._engine && View3D._engine.renderer === R ? Math.min(m, lim) : m; }; }
    const mudou = f !== ult || E !== engU; if (!mudou && f !== 'rapido') return; engU = E; const antes = ult; ult = f; if (f === 'original' && antes === 'original') return;
    const vistos = new Set(); E.scene.traverse((o) => { const m = o.material; if (!m) return; (Array.isArray(m) ? m : [m]).forEach((k) => MAPAS.forEach((n) => { const t = k[n]; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isVideoTexture) vistos.add(t); })); });
    vistos.forEach((t) => {
      let o = orig.get(t); if (f === 'rapido') { if (o) return; if (t.generateMipmaps || t.minFilter !== T.LinearFilter) { const q = R.properties.get(t); orig.set(t, { g: t.generateMipmaps, m: t.minFilter, gl: q.__version === t.version && q.__webglTexture || null }); t.generateMipmaps = false; t.minFilter = T.LinearFilter; filtrar(R, t, true); est.texturas++; } return; }
      if (o) { t.generateMipmaps = o.g; t.minFilter = o.m; orig.delete(t); filtrar(R, t, !!o.gl && R.properties.get(t).__webglTexture === o.gl); /* a mesma textura da placa ainda tem os níveis menores */ } else if (mudou && t.anisotropy > 1) filtrar(R, t, true);
    });
  }
  let n = 0; const iv = setInterval(() => { if (scripts() || ++n > 100) clearInterval(iv); }, 200); scripts();
  setInterval(() => { try { texturas(); } catch (e) { if (!est.erro) est.erro = String(e && e.message || e); } }, 1500);
  let tI = 0; window.Ritmo375 = { cfg, est, PADRAO, texturas, filtrar, /** versão do DESENHO da textura (ou da fonte dela), sem contar as trocas de filtro */ versao: (t) => (t ? t.version - (t._filtros379 || 0) : 0), /** o painel de informações pode ser refeito agora? */ hora() { const a = performance.now(); if (a - tI < cfg().info) return false; tI = a; return true; } };
})();
