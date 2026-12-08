/* =====================================================================================================================
 * js/assar-automatico.js — [341ª rodada, 11/11/2026] ASSAR AUTOMÁTICO (window.AssarAuto341)
 *
 * Pedido (verbatim): "No mapa 'IF-mapa.json', com os 13 prédios até agora, ficou com mais de 11000 objetos em cena. Deve haver algum jeito de
 * não ser um gargalo. [...] O 'assar' deve ser automático, uma opção nas configurações deve haver para isso (tornar automático ou não). Todas
 * as opções desse tipo (assar, fundir) devem estar marcadas por padrão."
 *
 * MEDIDO (IF-mapa com 13 prédios: 7.513 objetos, 2.051 paredes, 495 portas, 206 janelas; vista da rua): 20.305 chamadas de desenho — 6.749
 * de paredes, 6.045 de portas, ≈4.300 de janelas, 950 de mesas… quase nada estava assado (só o que a pessoa tinha assado à mão).
 *
 * O QUE FAZ: com "🔥 Assar automaticamente" ligado (Configurações 3D › ⚡ Mapas com milhares de objetos; padrão ligado), o Ver em 3D assa
 * sozinho tudo o que pode ser assado e ainda não está — paredes, batentes e guarnições das portas (a folha que abre continua solta), janelas
 * sem script e objetos parados (os que andam, acendem ou têm script ficam de fora, como no assar à mão). Usa o mesmo Assador (js/assador.js):
 * um grupo por camada (marcado "auto"), reaproveitado — as peças novas da camada entram no mesmo grupo; confere a cada 2 s se surgiram peças
 * novas (colar uma aba, desenhar paredes). Uma peça que a pessoa DESASSA à mão fica marcada e não é assada de novo sozinha.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().assarAuto341 !== false;
  const est = { ultima: null, total: 0, rodadas: 0 };
  let acc = 0, avisado = false, sigUlt = '';
  const LISTAS = [['walls', 'wall'], ['portas', 'porta'], ['janelas', 'janela'], ['objects', 'object']];

  /** quantas peças assáveis ainda estão fora do Assar (respeitando a marca de "desassada à mão") */
  function pendentes(m) {
    const A = window.Assador; if (!m || !A || !A.assavel) return 0; let n = 0;
    LISTAS.forEach(([k, kind]) => (m[k] || []).forEach((e) => { if (e && !e.assado && !e.naoAssar341 && A.assavel(e, kind)) n++; }));
    return n;
  }
  /** assa o que falta (devolve o resultado do Assador ou null) */
  function rodar(m, silencioso) {
    const A = window.Assador; if (!m || !A || !A.assarTudo) return null;
    const r = A.assarTudo(m, { auto: true }); est.ultima = r; est.rodadas++; est.total += r.n;
    if (r.n && !silencioso && !avisado) {
      avisado = true;
      try { if (window.Utils && Utils.toast) Utils.toast('🔥 Assado automático: ' + r.n + ' peça(s) paradas juntadas por material (menos chamadas de desenho). Desligue em Configurações 3D › ⚡ Mapas com milhares de objetos.', { type: 'ok', duration: 5200 }); } catch (e) { /* ignora */ }
    }
    return r;
  }
  /** assinatura barata do mapa (muda quando entram/saem peças) */
  const assinatura = (m) => (m.walls || []).length + '|' + (m.portas || []).length + '|' + (m.janelas || []).length + '|' + (m.objects || []).length + '|' + (m.assados || []).length + '|' + m.id;

  function gancho(dt, view) {
    if (!ligado() || !view || !view._map || !view._engine || !view._engine._ready) return;
    const ag = performance.now(); if (sigUlt && ag - acc < 2000) return; acc = ag;   /* relógio de verdade (o dt dos ganchos vem limitado a 0,25 s por chamada e escalonado) — e na hora, ao abrir o mapa */
    if (view._buildTool || view._arrastando || (window.Modeler3D && Modeler3D.isActive && Modeler3D.isActive())) return;   /* não mexe enquanto a pessoa constrói/arrasta */
    const m = view._map, sig = assinatura(m); if (sig === sigUlt) return;
    sigUlt = sig; if (pendentes(m) > 0) { rodar(m); sigUlt = assinatura(m); }
  }
  function instalar() {
    const E = window.EnvironmentTimeSystem; if (!E || !Array.isArray(E.porQuadro) || instalar.feito) return !!instalar.feito;
    instalar.feito = true; E.porQuadro.push((dt, view) => { try { gancho(dt, view); } catch (e) { console.warn('[AssarAuto]', e); } });
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }

  window.AssarAuto341 = { ligado, pendentes, rodar, estado: () => Object.assign({}, est), _reiniciar() { sigUlt = ''; acc = 0; avisado = false; } };
})();
