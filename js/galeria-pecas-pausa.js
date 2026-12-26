/* =====================================================================================================================
 * js/galeria-pecas-pausa.js — [329ª rodada] "Acessar modelos": portas numeradas, peças das ferramentas Porta/Janela na Apresentação e no
 * Interagir, "📍 Usar no mapa" e o MAPA DE TRÁS PARADO enquanto a tela cheia do catálogo estiver aberta.
 *
 * Pedidos (verbatim):
 *   • "Todas as portas devem ser numeradas, assim como as mesas são numeradas." → todos os modelos da ferramenta Porta viram "Porta N — …"
 *     (a Porta 4 e a Porta 5 continuam com os seus números; as outras recebem 1, 2, 3 e de 6 em diante, na ordem da lista).
 *   • "A um objeto 'esquadria de alumínio' que já está implementado, porém não está sendo possível acessá-lo. É semelhante a 'Porta 4'
 *     (hastes de alumínio e vidros)." → ela é um modelo da ferramenta JANELA (do chão à viga); agora a Apresentação dela mostra a esquadria
 *     (antes: um bloco maciço) e o botão "📍 Usar no mapa" deixa a ferramenta Janela escolhida já com ela — também pela busca do catálogo.
 *   • "Estava com um mapa relativamente com muitos objetos, travava um pouco em um pc sem placa de vídeo [...] O mapa 'atrás' não deve ficar
 *     sendo processado, pois a tela do 'Acessar modelos', ocupa toda a tela. Apenas um objeto está ali sendo renderizado." → enquanto o
 *     "Acessar modelos" (confinado ou em tela própria), a Apresentação ou o Interagir estiverem abertos, o laço do mapa 2D pula os quadros
 *     (como já fazia com o "Organizar" por cima) e o do Ver em 3D também (menos quando o próprio Interagir é que está usando o 3D).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  // ─────────────────────────── portas numeradas ───────────────────────────
  /* [331ª] TODOS os números fixos: a porta nova (18) não desloca a numeração das outras */
  const FIXOS = { padrao: 1, madeira: 2, metal: 3, aluminio_vidro_bandeira: 4, metal_amarela_x: 5, metal_amarela_2f: 6, metal_amarela_1f: 7, azul_visor_ret: 8, azul_visor_oval: 9, azul_visor_oval_dupla: 10, preta_lambri: 11, div_giro: 12, div_correr: 13, div_vao: 14, metal_veneziana_baixa: 15, metal_amarela_cadeado: 16, metal_fixadores_pegador: 17, azul_lisa: 18 };
  function numerarPortas() {
    const D = window.DOOR_TYPES; if (!D) return;
    const usados = new Set(Object.values(FIXOS)); let n = 1; const prox = () => { while (usados.has(n)) n++; usados.add(n); return n; };
    Object.keys(D).forEach((k) => {
      const t = D[k]; if (!t || typeof t.label !== 'string') return;
      let num = FIXOS[k]; if (!num) { const m = /^Porta (\d+) — /.exec(t.label); num = t._num329 || (m && +m[1]) || prox(); }
      t._num329 = num; usados.add(num);
      const base = t.label.replace(/^Porta \d+ — /, ''); const novo = 'Porta ' + num + ' — ' + base; if (t.label !== novo) t.label = novo;
    });
  }
  numerarPortas(); document.addEventListener('DOMContentLoaded', numerarPortas); [800, 2500, 6000].forEach((ms) => setTimeout(numerarPortas, ms));

  // ─────────────────────────── "📍 Usar no mapa" (ferramenta Porta/Janela já com o modelo) ───────────────────────────
  let pendente = null;   /* { kind, tipo } enquanto a ferramenta continuar a mesma */
  window.UsarPeca329 = function (kind, tipo) {
    const M = window.MapView;
    try { if (M && M._acessarModelosOverlay && M._closeAcessarModelosConfinado) M._closeAcessarModelosConfinado(); else if (window.App && App.currentView === 'modelos3d' && App.back) App.back('mapa'); } catch (e) { /* ignora */ }
    pendente = { kind, tipo };
    setTimeout(() => {
      try { if (M && M._navMode && M._toggleNavMode) M._toggleNavMode(); if (M && M._setPTool) M._setPTool(kind); } catch (e) { /* ignora */ }
      const TT = kind === 'porta' ? window.DOOR_TYPES : window.WINDOW_TYPES, rot = (TT && TT[tipo] && TT[tipo].label) || tipo;
      try { Utils.toast('📍 Ferramenta ' + (kind === 'porta' ? 'Porta' : 'Janela') + ' com "' + rot + '": clique numa parede para colocar.', { duration: 3200 }); } catch (e) { /* ignora */ }
    }, 250);
  };
  (function ganchoMapping() {
    const Mp = window.Mapping; if (!Mp || !Mp.addDoor || !Mp.addWindow) { setTimeout(ganchoMapping, 400); return; } if (Mp._pecas329) return; Mp._pecas329 = true;
    const aplicar = (kind, extra) => {
      const M = window.MapView; if (!pendente || pendente.kind !== kind || !M || M._ptool !== kind) { if (pendente && M && M._ptool !== pendente.kind) pendente = null; return extra; }
      const TT = kind === 'porta' ? window.DOOR_TYPES : window.WINDOW_TYPES, def = (TT && TT[pendente.tipo]) || {};
      let pr = Object.assign({}, def.preset || {}); try { if (kind === 'porta' && window.MetalDoors && MetalDoors.presetDe) pr = Object.assign(pr, MetalDoors.presetDe(pendente.tipo) || {}); } catch (e) { /* ignora */ }
      const out = Object.assign({}, extra || {}, { tipo: pendente.tipo });
      ['largura', 'altura', 'alturaPeitoril'].forEach((k) => { if (pr[k] != null && (extra || {})[k] == null) out[k] = pr[k]; });
      if (pr.colorRGB !== undefined && (extra || {}).colorRGB == null) out.colorRGB = pr.colorRGB;
      return out;
    };
    const d0 = Mp.addDoor, w0 = Mp.addWindow;
    Mp.addDoor = function (map, x, y, extra) { return d0.call(this, map, x, y, aplicar('porta', extra)); };
    Mp.addWindow = function (map, x, y, extra) { return w0.call(this, map, x, y, aplicar('janela', extra)); };
  })();

  // ─────────────────────────── Interagir com a peça (porta/janela da ferramenta) ───────────────────────────
  (function ganchoInteragir() {
    const I = window.InteragirObjeto, OD = window.ObjDocs; if (!I || !OD || !OD._cenaPeca || !OD._cenaDe) { setTimeout(ganchoInteragir, 600); return; } if (OD._pecaInteragir329) return; OD._pecaInteragir329 = true;
    const c0 = OD._cenaDe;
    OD._cenaDe = function (tipo, modelo) { if ((tipo === 'porta' || tipo === 'janela') && modelo && String(modelo).indexOf('ferr:') === 0) return OD._cenaPeca(tipo, String(modelo).slice(5)); return c0.apply(this, arguments); };
  })();

  // ─────────────────────────── mapa de trás parado ───────────────────────────
  const visivel = (el) => !!(el && el.isConnected && el.style.display !== 'none' && el.getClientRects().length);
  /* [369ª lote 1] era chamado a cada quadro do mapa 2D (pelo _organizeIsOpen) e o getClientRects obrigava o navegador a medir a página
     inteira (~1 s a cada 8 s com a galeria de 2.600 cartões atrás das Configurações). Agora a resposta vale por 250 ms. */
  let memoT = -1e9, memoV = false;
  function catalogoAberto() { const t = performance.now(); if (t - memoT < 250) return memoV; memoT = t; memoV = catalogoAberto0(); return memoV; }
  function catalogoAberto0() {
    const M = window.MapView;
    if (M && visivel(M._acessarModelosOverlay)) return true;
    if (window.App && App.currentView === 'modelos3d') return true;
    if (document.querySelector('.apres-fundo')) return true;
    return false;
  }
  const interagindo = () => !!(window.InteragirObjeto && InteragirObjeto.ativo && InteragirObjeto.ativo());
  window.TelaCheiaCatalogo329 = { aberto: () => catalogoAberto() || interagindo() };
  (function ganchoMapa() {
    const M = window.MapView; if (!M || typeof M._organizeIsOpen !== 'function') { setTimeout(ganchoMapa, 500); return; } if (M._pausa329) return; M._pausa329 = true;
    const o0 = M._organizeIsOpen;
    /* o laço do 2D já pula o quadro inteiro com o "Organizar" por cima — vale também com o catálogo/Apresentação/Interagir (só para o desenho:
       os atalhos de teclado do mapa também ficam quietos, como no Organizar) */
    M._organizeIsOpen = function () { return o0.apply(this, arguments) || catalogoAberto() || interagindo(); };
  })();
  (function ganchoV3D() {
    const V = window.View3D; if (!V || typeof V._loop !== 'function') { setTimeout(ganchoV3D, 500); return; } if (V._pausa329) return; V._pausa329 = true;
    const l0 = V._loop;
    V._loop = function (t) {
      if (this._running && catalogoAberto() && !interagindo()) { this._lastT = t; this._rafPausa329 = requestAnimationFrame((tt) => this._loop(tt)); return; }
      return l0.apply(this, arguments);
    };
  })();
})();
