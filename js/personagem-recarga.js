/* =====================================================================================================================
 * js/personagem-recarga.js — [288ª rodada, 25/10/2026] O PERSONAGEM VOLTA PARA ONDE ESTAVA DEPOIS DE RECARREGAR (Ctrl+Shift+R).
 *
 * Pedido: "Por algum motivo, às vezes, ao recarregar a página com CTRL+SHIFT+R (para não ser pelo cache), e ir para o mapa novamente, no
 * 'Ver em 3D', o personagem acaba aparecendo em uma outra posição no cenário que não estava antes. Quando acontece, acaba indo para algum
 * valor com x negativo."
 * CAUSA: a posição do personagem só sobrevivia à recarga com a opção "guardar apontamento/posição do personagem" ligada; desligada (padrão),
 *   o estado do último "Ver em 3D" (View3D._v3dEstadoSalvo) morre com a página e o 3D nasce no personagem 2D — que, com o Modo Navegação
 *   ligado, é criado no CENTRO do desenho (Mapping.recalcBounds) no primeiro quadro, antes de qualquer restauração. Em mapas desenhados
 *   mais para o lado negativo de X, o centro cai em x negativo: "uma outra posição que não estava antes". O estado por mapa
 *   (PersonagemMapa, 'personagemPorMapa') só era gravado ao TROCAR de mapa.
 * AGORA:
 *   • o estado do personagem (2D + câmera do 3D, gravidade) é guardado POR MAPA sempre que fica parado ~1,5 s depois de mudar e ao sair do 3D
 *     (fora do ensaio "Interagir", do modo foto e do voo de apresentação);
 *   • na primeira entrada da página no 3D/2D desse mapa, se não houver estado vivo, ele é aplicado antes de o personagem "nascer" no centro.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PM = () => window.PersonagemMapa, V3 = () => window.View3D, MV = () => window.MapView;
  let TODOS = null, carregando = null;
  const aplicados = new Set();
  function carregar() { if (TODOS || carregando) return carregando; carregando = (async () => { try { TODOS = Object.assign({}, (await DB.getSetting('personagemPorMapa', null)) || {}); }   /* CÓPIA: mexer no objeto do cache de ajustes faria o setSetting achar 'valor igual' e não gravar */ catch (e) { TODOS = {}; } return TODOS; })(); return carregando; }
  const mapaId = () => { const v = V3(), m = MV(); return (v && v._container && v._map && v._map.id) || (m && m._map && m._map.id) || null; };
  const ocupado = () => { const v = V3(); return !!((window.InteragirObjeto && InteragirObjeto.ativo && InteragirObjeto.ativo()) || (v && (v._fotoCamMode || v._flythroughActive))); };
  const valido = (e) => e && ((e.camera3D && Number.isFinite(e.camera3D.x)) || (e.personagem2D && Number.isFinite(e.personagem2D.x)));

  /** aplica o estado guardado do mapa uma vez por página, só se não houver estado vivo */
  function aplicarSeFaltar(id) {
    if (!id || aplicados.has(id) || !TODOS || String(id).indexOf('ensaio-') === 0) return false;
    aplicados.add(id); const est = TODOS[id]; if (!valido(est)) return false;
    const v = V3(), m = MV();
    if (v && v._v3dEstadoSalvo) return false;   /* já há estado desta sessão */
    try { PM() && PM().aplicar(est); } catch (e) { return false; }
    /* o estado 3D guardado leva junto a referência do personagem 2D (senão o mount acharia que o 2D "andou" e usaria o 2D) */
    try { if (v && v._v3dEstadoSalvo && est.personagem2D) v._v3dEstadoSalvo.p2d = { x: est.personagem2D.x, y: est.personagem2D.y, angulo: est.personagem2D.angulo || 0 }; } catch (e) { /* ignora */ }
    void m; return true;
  }
  /* 3D: antes do mount, aplica o estado guardado (primeira vez nesta página) */
  function instalar() {
    const v = V3(), m = MV(); if (!v || !v.mount || !m || !window.PersonagemMapa) return false; if (v.mount._p288) return true;
    const mt0 = v.mount;
    v.mount = async function (container, opc) {
      try { await carregar(); const id = (opc && opc.ambienteId) || (m._map && m._map.id) || (await DB.getSetting('ambienteAtualId', null)); aplicarSeFaltar(id); } catch (e) { /* ignora */ }
      return mt0.apply(this, arguments);
    };
    v.mount._p288 = true;
    const um0 = v.unmount;
    v.unmount = function () {
      const id = this._map && this._map.id, r = um0.apply(this, arguments);
      try { if (id && !ocupado() && String(id).indexOf('ensaio-') !== 0) { const est = PM().capturarAtual(); if (valido(est)) { TODOS = TODOS || {}; TODOS[id] = est; PM().guardarParaMapa(id, est); } } } catch (e) { /* ignora */ }
      return r;
    };
    /* 2D: o personagem "nasce" no estado guardado em vez do centro do desenho */
    const up0 = m._updatePersonagem2D;
    if (typeof up0 === 'function') m._updatePersonagem2D = function () {
      if (!this._personagem2D && this._map && TODOS && !aplicados.has(this._map.id)) { const est = TODOS[this._map.id]; aplicados.add(this._map.id); if (valido(est)) try { PM().aplicar(est); if (V3() && V3()._v3dEstadoSalvo && est.personagem2D) V3()._v3dEstadoSalvo.p2d = { x: est.personagem2D.x, y: est.personagem2D.y, angulo: est.personagem2D.angulo || 0 }; } catch (e) { /* ignora */ } }
      return up0.apply(this, arguments);
    };
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  carregar();
  /* guarda por mapa quando o personagem fica parado (~1,5 s) depois de mudar — 1 gravação por parada */
  let ultimo = null, desde = 0, gravado = null;
  setInterval(() => {
    try {
      if (!TODOS || ocupado() || document.hidden) return; const id = mapaId(); if (!id || String(id).indexOf('ensaio-') === 0 || !PM()) return;
      if (!aplicados.has(id)) { aplicarSeFaltar(id); return; }   /* primeiro o estado guardado (nunca gravar por cima dele o personagem recém-nascido no centro) */
      const v = V3(), m = MV(); if (!(v && v._container) && !(m && m._personagem2D)) return;
      const est = PM().capturarAtual(); if (!valido(est)) return;
      const k = id + JSON.stringify([est.personagem2D, est.camera3D && [est.camera3D.x, est.camera3D.y, est.camera3D.z, est.camera3D.yaw, est.camera3D.pitch, est.camera3D.gravityEnabled]]);
      if (k !== ultimo) { ultimo = k; desde = Date.now(); return; }
      if (k === gravado || Date.now() - desde < 1500) return;
      gravado = k; TODOS[id] = est; aplicados.add(id); PM().guardarParaMapa(id, est);
    } catch (e) { /* ignora */ }
  }, 500);
  window.PersonagemRecarga288 = { carregar, aplicarSeFaltar, todos: () => TODOS };
})();
