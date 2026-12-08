/* js/correcoes-354a.js — [354ª] lote A: interação no "Ver em 3D" e seleção travada no 2D (window.Correcoes354a).
 *
 * Pedidos (verbatim):
 *  • "Sobre as interações no 'Ver em 3D' com o 'E' e outras interações com portas e janelas, por exemplo, as animações e interações não estão
 *    ocorrendo. [...] Verifique o que está acontecendo, implemente a solução e explique o que aconteceu."
 *  • "havia duas portas (porta 4) uma do lado da outra, eu dava dois cliques numa abria e fechava, mirava na outra e, em vez de essa outra abrir
 *    e fechar, apenas a primeira porta respondia. [...] Duas portas colocadas exatamente embaixo (no andar de baixo, y global igual a 0) estavam
 *    tendo o clique interceptado pelas portas de cima."
 *  • "Sobre selecionar os objetos, em algum momento, parou de selecionar os objetos. Tive que fechar o navegador e reabrir o app."
 *
 * CAUSAS (reproduzidas com o IF-mapa enviado):
 *  1. Tecla E: as 207 portas do IF-mapa têm o Script padrão de abrir/fechar (Gatilho "Ao Clicar Duas Vezes"). A interação da tecla E só
 *     tratava portas SEM script (js/porta-abertura-angulo.js: "porta-sem-script-334") — com script, o E não achava nenhuma ação e nada
 *     acontecia (a mira acertava a porta certa; a lista de ações vinha vazia). Agora o E dispara o mesmo Gatilho do duplo clique, para portas
 *     e janelas com script.
 *  2. Duplo clique pegando a porta errada: a tecla E e a dica usam a MIRA da tela (o ponto do cursor quando o ponteiro está solto); o duplo
 *     clique usava sempre o CENTRO da tela (centerRay) e o teste por caixas. Com o cursor solto, mirando a porta da direita com o mouse e o
 *     centro da tela na da esquerda (ou na de cima, olhando um pouco para cima), quem abria era a do centro. Agora o duplo clique e o botão
 *     direito usam o mesmo raio e o mesmo alvo da mira (o primeiro triângulo de verdade atingido).
 *  3. Seleção do 2D que parou: o clique no mapa é ignorado enquanto algum modo especial está ligado (posicionar foto/item, definir a rotação
 *     do pino de foto, girar arrastando, escolher posição, desenhar eletrocalha/corrimão). Se um desses modos fica ligado sem a barra dele na
 *     tela (a barra fechou por outro caminho), o mapa para de selecionar e de mostrar o destaque até recarregar. Agora: 3 cliques sem efeito
 *     com um desses modos ligado → aviso com "🔓 Destravar a seleção" (desliga o modo preso) — e o gravador de passos registra o modo ligado.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, o); } catch (e) { /* ignora */ } };
  const diag = (t, d) => { try { if (window.StepRecorder) StepRecorder.diag(t, d); } catch (e) { /* ignora */ } };

  /* ───────── 1) E nas portas/janelas com Script (Gatilho "Ao Clicar Duas Vezes") ───────── */
  const temDuplo = (ref) => { const cs = (window.Components && Components.ensureComponents) ? (Components.ensureComponents(ref) || []) : (ref.components || []); return cs.some((c) => c && c.type === 'EventTrigger' && c.enabled !== false && (c.events || []).some((ev) => ev.event === 'onDoubleClick')); };
  const maxDe = (d) => (+d.anguloMax334 > 0 && +d.anguloMax334 < 90 ? +d.anguloMax334 : 90);
  function instalarE() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._e354) return true; I._e354 = true;
    I.registrar({ id: 'abertura-script-354', prioridade: 2, alvo(m, view) {
      const pk = m.malha && m.malha.userData && m.malha.userData.pick; if (!pk || !pk.ref || (pk.type !== 'porta' && pk.type !== 'janela')) return null;
      const d = pk.ref; if (!temDuplo(d)) return null;
      const ab = d.aberta || (+d.anguloAbertura || 0) > maxDe(d) / 2, nome = pk.type === 'porta' ? 'a porta' : 'a janela';
      return { rotulo: (ab ? 'fechar ' : 'abrir ') + nome, executar: () => {
        const V = view || window.View3D; try { window.SceneEventBus && SceneEventBus.emit && SceneEventBus.emit('onDoubleClick', d, { pointer: null, camera: V && V._camera }, { map: V && V._map, view3d: V }); } catch (e) { console.warn('[354ª] E → Gatilho', e); }
        diag('tecla-e', { alvo: pk.type, id: d.id, acao: ab ? 'fechar' : 'abrir', via: 'Gatilho Ao Clicar Duas Vezes' });
      } };
    } });
    return true;
  }

  /* ───────── 2) duplo clique / botão direito com o mesmo raio e alvo da mira ───────── */
  let cursor = null; document.addEventListener('mousemove', (e) => { if (!document.pointerLockElement) cursor = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  function raioDaMira(V) {
    const eng = V._engine; if (!eng) return null; if (document.pointerLockElement || !cursor || performance.now() - cursor.t > 30000 || !eng.rayFromScreenPoint) return null;
    const cv = eng.canvas && eng.canvas.isConnected ? eng.canvas : (eng.renderer && eng.renderer.domElement); if (!cv) return null; const q = cv.getBoundingClientRect();
    if (cursor.x < q.left || cursor.x > q.right || cursor.y < q.top || cursor.y > q.bottom) return null;
    return eng.rayFromScreenPoint((cursor.x - q.left) / q.width * 2 - 1, -((cursor.y - q.top) / q.height * 2 - 1));
  }
  function instalarDuplo() {
    const V = window.View3D, E = window.Engine3D; if (!V || typeof V._dispatchMouseHit3D !== 'function' || !E || !E.prototype) return false; if (V._duplo354) return true; V._duplo354 = true;
    const c0 = E.prototype.centerRay, p0 = E.prototype.pickFromRay;
    E.prototype.centerRay = function (cam) { return this._raio354 || c0.call(this, cam); };
    E.prototype.pickFromRay = function (o, d) { if (this._hit354 !== undefined) return this._hit354; return p0.call(this, o, d); };
    const d0 = V._dispatchMouseHit3D;
    V._dispatchMouseHit3D = function (evento) {
      const eng = this._engine; if (!eng || !window.Interacao || !Interacao.mira) return d0.apply(this, arguments);
      let hit, raio = null;
      try {
        raio = raioDaMira(this);
        const m = Interacao.mira(this, 400), pk = m && m.malha && m.malha.userData && m.malha.userData.pick;
        if (pk && pk.ref && (pk.type === 'porta' || pk.type === 'janela' || pk.type === 'object' || pk.type === 'item')) hit = { type: pk.type, id: pk.id != null ? pk.id : pk.ref.id, ref: pk.ref, radius: pk.radius, pos: pk.pos, center: pk.pos, obb: pk.obb, t: m.dist };
      } catch (e) { hit = undefined; }
      eng._raio354 = raio || undefined; eng._hit354 = hit;   /* undefined = o teste antigo (caixas) decide */
      try { return d0.apply(this, arguments); } finally { eng._raio354 = undefined; eng._hit354 = undefined; if (evento === 'DoubleClick') diag('duplo-clique-3d', { alvo: hit ? hit.type + ':' + (hit.ref && hit.ref.id) : '(teste antigo)', raio: raio ? 'cursor' : 'centro da tela' }); }
    };
    return true;
  }

  /* ───────── 3) 2D: modo especial preso bloqueando a seleção ───────── */
  const MODOS = [
    ['posicionar uma foto no mapa', (M) => !!M._photoPlacementId, (M) => { M._photoPlacementId = null; }],
    ['posicionar um item no mapa', (M) => !!M._itemPlacementId, (M) => { M._itemPlacementId = null; }],
    ['definir a rotação do pino da foto', (M) => !!M._fotoPinRotDefining, (M) => { M._fotoPinRotDefining = null; }],
    ['girar a vista arrastando', (M) => !!M._mapDragRotateAtivo, (M) => { M._mapDragRotateAtivo = false; }],
    ['escolher uma posição no mapa', (M) => !!M._mapPositionPickerActive, (M) => { M._mapPositionPickerActive = false; }],
    ['desenhar o corrimão', () => !!(window.RailingDraw && RailingDraw.sessao && RailingDraw.sessao.ativa), () => { try { RailingDraw.sessao.ativa = false; } catch (e) { /* ignora */ } }],
    ['desenhar a eletrocalha', () => !!(window.CableTrayDraw && CableTrayDraw.ativo2D && CableTrayDraw.ativo2D()), () => { try { if (CableTrayDraw.cancelar) CableTrayDraw.cancelar(); else if (CableTrayDraw.sair) CableTrayDraw.sair(); } catch (e) { /* ignora */ } }],
  ];
  const modosLigados = (M) => MODOS.filter((x) => { try { return x[1](M); } catch (e) { return false; } });
  const ST = { n: 0, t: 0, aviso: null };
  function sigSel(M) { const R = M._renderer || {}; return [R.selectedObjectId, R.selectedWallId, R.selectedDoorId, R.selectedWindowId, R.selectedTextId, M._selectedObjectId, (M._toolSelection && M._toolSelection.size) || 0].join('|'); }
  function vigiar2D() {
    document.addEventListener('pointerdown', (e) => {
      const M = window.MapView, R = M && M._renderer; if (!R || !R.canvas || e.target !== R.canvas || e.button !== 0 || M._navMode) return;
      const lig = modosLigados(M); if (!lig.length) { ST.n = 0; return; }
      const antes = sigSel(M);
      setTimeout(() => {
        if (sigSel(M) !== antes) { ST.n = 0; return; }
        const ag = performance.now(); ST.n = ag - ST.t < 15000 ? ST.n + 1 : 1; ST.t = ag;
        diag('selecao-2d-bloqueada', { modos: lig.map((x) => x[0]), cliquesSemEfeito: ST.n });
        if (ST.n >= 3 && !(ST.aviso && ST.aviso.isConnected)) avisar(M, lig);
      }, 120);
    }, true);
  }
  function avisar(M, lig) {
    const d = document.createElement('div'); ST.aviso = d;
    d.style.cssText = 'position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:100000;background:#1f2937;color:#f9fafb;border:1px solid #f59e0b;border-radius:10px;padding:10px 12px;font:13px system-ui;max-width:min(520px,calc(100vw - 32px));box-shadow:0 8px 24px rgba(0,0,0,.4)';
    d.innerHTML = '<b>🔒 O mapa não está selecionando</b><div style="margin:4px 0 8px;opacity:.9">Um modo especial ficou ligado e segura os cliques: <b>' + lig.map((x) => x[0]).join(', ') + '</b>.</div>'
      + '<button type="button" data-a="sim" class="btn sm" style="margin-right:6px">🔓 Destravar a seleção</button><button type="button" data-a="nao" class="btn secondary sm">Deixar assim</button>';
    d.querySelector('[data-a="sim"]').onclick = () => { lig.forEach((x) => { try { x[2](M); } catch (e) { /* ignora */ } }); ST.n = 0; d.remove(); M._redrawDirty = true; toast('🔓 Seleção destravada.', { duration: 2200 }); diag('selecao-2d-destravada', { modos: lig.map((x) => x[0]) }); };
    d.querySelector('[data-a="nao"]').onclick = () => { ST.n = -999; d.remove(); };
    document.body.appendChild(d); setTimeout(() => { if (d.isConnected) d.remove(); }, 20000);
  }

  function iniciar() { const a = instalarE(), b = instalarDuplo(); if (!(a && b)) setTimeout(iniciar, 700); }
  iniciar(); vigiar2D();
  window.Correcoes354a = { instalarE, instalarDuplo, modosLigados, MODOS, raioDaMira, temDuplo };
})();
