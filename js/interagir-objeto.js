/* =====================================================================================================================
 * js/interagir-objeto.js — [224ª] BOTÃO "INTERAGIR" DA APRESENTAÇÃO E DO "VER EM 3D" DE ACESSAR MODELOS (window.InteragirObjeto).
 *
 * Pedido: "Tanto na Apresentação quanto em Acessar modelos > Ver em 3D, deve haver um botão 'interagir'. Que muda para a câmera do
 * personagem e permite interagir com o objeto da mesma forma que no Ver em 3D completo e tem um botão para retornar ao estado em que
 * estava."
 * Como funciona: monta o "Ver em 3D" de verdade (View3D, com personagem, mira, clique/duplo clique, scripts do objeto, Trena…) numa
 * camada por cima da tela, sobre um MAPA DE ENSAIO só em memória contendo apenas o objeto (mesmo cenário do estúdio: o objeto na origem,
 * o chão do mundo configurado). Nada desse mapa vai para o banco: DB.getMap devolve o ensaio e DB.saveMap o ignora. O personagem nasce
 * de frente para o objeto, a uma distância proporcional ao tamanho dele. "↩ Voltar" desmonta o 3D de ensaio e devolve TUDO como estava:
 * a Apresentação/visualizador (que ficaram só escondidos e pausados por baixo, com a mesma câmera/variação), a posição do personagem do
 * mapa real (MapView._personagem2D e o estado salvo do 3D) e as preferências de recarga do personagem.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PREFIXO = 'ensaio-';
  let ensaio = null;   // { mapa, el, cont, antes, aoVoltar }

  /* ---- mapa de ensaio fora do banco ---- */
  (function instalarDB() {
    const D = window.DB; if (!D || D._ensaioPatch) return; D._ensaioPatch = true;
    const g0 = D.getMap, s0 = D.saveMap;
    D.getMap = async function (id) { if (ensaio && id === ensaio.mapa.id) return ensaio.mapa; return g0.apply(this, arguments); };
    D.saveMap = function (m) { if (m && typeof m.id === 'string' && m.id.indexOf(PREFIXO) === 0) return Promise.resolve(m); return s0.apply(this, arguments); };
  })();

  function mapaDe(tipo, modelo, objBase) {
    let mapa, obj;
    if (window.ObjDocs && ObjDocs._cenaDe && !objBase) ({ mapa, obj } = ObjDocs._cenaDe(tipo, modelo, false));
    else {
      mapa = { objects: [], walls: [], portas: [], janelas: [], alturaPiso: 2.8 };
      obj = Mapping.addObject(mapa, 0, 0, tipo, Object.assign({ elevacao: 0, _naoEmpilhar: true }, modelo ? { modelo } : {}));
      if (objBase) ['largura', 'profundidade', 'altura', 'raio', 'cor', 'modelo', 'customMesh', 'customMeshXform', 'elevacao', 'semY0'].forEach((k) => { if (objBase[k] !== undefined) obj[k] = JSON.parse(JSON.stringify(objBase[k])); });
      obj.x = 0; obj.y = 0; obj.angulo = 0;
    }
    const lid = 'l-' + PREFIXO;
    mapa.id = PREFIXO + Date.now().toString(36); mapa.nome = 'Ensaio do objeto'; mapa.layers = [{ id: lid, nome: 'Camada 1', visivel: true, bloqueada: false, opacidade: 255 }];
    mapa.bounds = { minX: -12, minY: -12, maxX: 12, maxY: 12 };
    (mapa.objects || []).forEach((o) => { o.layerId = lid; });
    return { mapa, obj };
  }

  const CHAVES_CFG = ['mapa2DApontamentoRecargaYaw', 'mapa2DApontamentoRecargaPitch', 'mapa2DPersonagemRecargaX', 'mapa2DPersonagemRecargaY'];

  /** abrir({ tipo, modelo, obj?, esconder:[el], pausar(), retomar() }) */
  async function abrir(o) {
    if (ensaio) return false;
    const V = window.View3D; if (!V || !V.mount) { try { Utils.toast('O Ver em 3D não está disponível.', { type: 'warn' }); } catch (e) { /* ignora */ } return false; }
    if (V._container) { try { Utils.toast('Feche o Ver em 3D aberto antes de interagir com o objeto.', { type: 'warn' }); } catch (e) { /* ignora */ } return false; }
    const { mapa, obj } = mapaDe(o.tipo, o.modelo, o.obj);
    const cfg = (window.MapConfig && MapConfig._cache) || {};
    const antes = {
      p2d: window.MapView ? MapView._personagem2D : undefined,
      salvo: V._v3dEstadoSalvo, camera: V._camera ? Object.assign({}, V._camera) : null, map: V._map, grav: V._gravityEnabled,
      cfg: CHAVES_CFG.reduce((a, k) => { a[k] = cfg[k]; return a; }, {}),
    };
    const el = document.createElement('div'); el.className = 'interagirTela';
    /* [225ª] "ao clicar para 'Interagir', a tela do 3D que aparecer deve ocupar toda a tela, para não ficar o cabeçalho do mapa 2D e gerar
       confusão de qual botão voltar apertar" — tela cheia, por cima de qualquer cabeçalho (o cabeçalho do 3D fica dentro dele, no ESC) */
    el.style.cssText = 'position:fixed;inset:0;z-index:100002;background:#0b0f16;display:flex;flex-direction:column'; document.body.classList.add('interagirTela-ativo');
    el.innerHTML = '<div class="interagirTela-cont" style="position:relative;flex:1;min-height:0"></div>'
      + '<button type="button" class="btn sm interagirTela-voltar" title="Voltar para onde estava (Apresentação / visualizador), com a mesma câmera" style="position:absolute;right:12px;bottom:12px;z-index:50;width:auto;box-shadow:0 2px 10px rgba(0,0,0,.5)">↩ Voltar</button>';
    document.body.appendChild(el);
    ensaio = { mapa, el, cont: el.querySelector('.interagirTela-cont'), antes, o };
    (o.esconder || []).forEach((x) => { if (x) { x.dataset.interagirDisplay = x.style.display || ''; x.style.display = 'none'; } });
    try { o.pausar && o.pausar(); } catch (e) { /* ignora */ }
    el.querySelector('.interagirTela-voltar').onclick = () => voltar();
    try {
      if (window.MapView) MapView._personagem2D = null;
      V._v3dEstadoSalvo = null;
      await V.mount(ensaio.cont, { ambienteId: mapa.id });
      const W = Math.max(+obj.largura || (+obj.raio || 0.3) * 2 || 0.6, +obj.profundidade || 0.6), dist = Math.max(1.6, W / 2 + 1.3);
      V._camera.x = 0; V._camera.z = -dist; V._camera.yaw = 0; V._camera.pitch = (+obj.altura || 1) > 3 ? 0.25 : -0.12;
    } catch (e) {
      console.warn('[Interagir]', e);
      try { Utils.toast('Não consegui abrir o objeto para interagir.', { type: 'danger' }); } catch (_) { /* ignora */ }
      voltar(); return false;
    }
    return true;
  }

  function voltar() {
    const s = ensaio; if (!s) return;
    const V = window.View3D;
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
    try { if (V && V._container === s.cont) V.unmount(); } catch (e) { console.warn('[Interagir] desmontar', e); }
    try {
      if (V) { V._v3dEstadoSalvo = s.antes.salvo; if (s.antes.camera) V._camera = s.antes.camera; V._map = s.antes.map; V._gravityEnabled = s.antes.grav; }
      if (window.MapView && s.antes.p2d !== undefined) MapView._personagem2D = s.antes.p2d;
      const cache = window.MapConfig && MapConfig._cache;
      if (cache) {
        const mud = CHAVES_CFG.some((k) => cache[k] !== s.antes.cfg[k]);
        if (mud && MapConfig.set) MapConfig.set(Object.assign({}, s.antes.cfg));
      }
    } catch (e) { /* ignora */ }
    s.el.remove(); document.body.classList.remove('interagirTela-ativo');
    (s.o.esconder || []).forEach((x) => { if (x) { x.style.display = x.dataset.interagirDisplay || ''; delete x.dataset.interagirDisplay; } });
    ensaio = null;
    try { s.o.retomar && s.o.retomar(); } catch (e) { /* ignora */ }
  }

  window.InteragirObjeto = { abrir, voltar, ativo: () => !!ensaio, _ensaio: () => ensaio, PREFIXO };
})();
