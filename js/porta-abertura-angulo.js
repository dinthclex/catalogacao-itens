/* js/porta-abertura-angulo.js — [334ª] PORTA: ângulo máximo de abertura, controle deslizante da abertura no 3D e o script de abrir/fechar
 * que faltava (window.PortaAbertura334).
 *
 * Pedidos (verbatim):
 *   • "A porta que é colocada em uma parede está vindo sem o script de animação de abrir e fechar dela. Testei com a porta 12 (personalizado
 *     nas medidas) embutida dentro de uma parede do tipo 'Painel de fibra / naval' [...] Tentei acessar o script pelo botão 'Editar
 *     componente...', da janela de propriedades, porém não havia script. Deve ser possível definir o ângulo de abertura da porta, ou seja,
 *     em vez de ser 0 graus e 90 graus, poder ser outros ângulos. Isto é útil para uma parede próxima a maçaneta para que a maçaneta não
 *     entre para dentro da parede."
 *   • "Deve ter um controle deslizante para a abertura da porta no 3D (não simplesmente um checkbox), assim como na janela 'Alumínio --
 *     basculante alta, 2 folhas, alavanca à esquerda' tem o campo 'Folha esquerda (basculante, eixo em cima) (%)'."
 *
 *   • Seção "🚪 Abertura" na janela da Porta (2D e 3D): "Abre até (°)" (5 a 90; padrão 90) e "Abertura agora (°)" (deslizante de 0 até o
 *     máximo; anima no Ver em 3D). Grava el.anguloMax334 e el.anguloAbertura.
 *   • O máximo vale para tudo que abre a porta (caixa "Aberta", duplo clique pelo script, E, Scripts): a cada quadro, uma porta com máximo
 *     menor que 90° que recebeu 90° passa a ir só até o máximo; e se o script de sempre (que decide "aberta" por > 45°) pedir 90° com a porta
 *     já no máximo, ela fecha — o duplo clique continua alternando abre/fecha.
 *   • Porta sem Script: a seção mostra "➕ Pôr o script de abrir/fechar (duplo clique)" (o molde do tipo Porta; sem molde, o script padrão).
 *     E, mesmo sem script, E / duplo clique na porta no 3D abre e fecha (até o máximo).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  /* [361ª] "Na seção '🚪 Abertura' (da janela de propriedades), deve ser possível abrir até 135 graus. Tendo o valor 90 graus como padrão." */
  const MAX361 = 135;
  const maxDe = (d) => { const v = +d.anguloMax334; return Number.isFinite(v) && v > 0 && v <= MAX361 ? v : 90; };
  const anguloDe = (d) => ((d.anguloAbertura != null && d.anguloAbertura !== '') ? +d.anguloAbertura : (d.aberta ? 90 : 0));
  const temScript = (d) => Array.isArray(d.components) && d.components.some((c) => c && c.type === 'Script' && c.enabled !== false);
  function copias(id) {
    const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const d = m && (m.portas || []).find((x) => x && x.id === id); if (d) out.add(d); });
    return [...out];
  }

  /* ─────────── o máximo vale a cada quadro ─────────── */
  const ant = new Map();
  function aplicarMaximo(engine) {
    const ps = engine && engine.mapData && engine.mapData.portas; if (!ps || !ps.length) return;
    for (const d of ps) {
      if (!d || !(+d.anguloMax334 > 0 && Math.abs(+d.anguloMax334 - 90) > 0.01)) continue;
      const mx = maxDe(d), a = anguloDe(d), prev = ant.get(d.id);
      let novo = null;
      if (a > mx + 0.01) novo = (a >= 89.99 && prev != null && prev >= mx - 0.01) ? 0 : mx;   /* o script pediu 90° com a porta já no máximo → fecha */
      else if (mx > 90 && Math.abs(a - 90) < 0.01 && (prev == null || prev < 89.99)) novo = mx;   /* [361ª] máximo > 90°: o "abrir" de 90° dos scripts antigos vai até o máximo */
      if (novo != null) { d.anguloAbertura = novo; d.aberta = novo > 0; }
      ant.set(d.id, anguloDe(d));
    }
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._updateDoorAnimations) return false; if (E.prototype._pa334) return true; E.prototype._pa334 = true;
    const u0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) { try { aplicarMaximo(this); } catch (e) { /* ignora */ } return u0.apply(this, arguments); };
    return true;
  }

  /* ─────────── E / duplo clique numa porta sem script ─────────── */
  function instalarInteracao() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._pa334) return true; I._pa334 = true;
    I.registrar({ id: 'porta-sem-script-334', prioridade: 2, alvo(m, view) {
      const pk = m.malha && m.malha.userData.pick, d = pk && pk.type === 'porta' ? pk.ref : null; if (!d || temScript(d)) return null;
      const ab = anguloDe(d) > maxDe(d) / 2;
      return { rotulo: ab ? 'fechar a porta' : 'abrir a porta', executar: () => { const v = ab ? 0 : maxDe(d); copias(d.id).concat([d]).forEach((x) => { x.anguloAbertura = v; x.aberta = v > 0; }); try { if (window.DB && view && view._map) DB.saveMap(view._map); } catch (e) { /* ignora */ } } };
    } });
    return true;
  }

  /* ─────────── script padrão ─────────── */
  const SCRIPT_RESERVA = ['function Start() {', '  if (obj.anguloAbertura === undefined) obj.anguloAbertura = obj.aberta ? 90 : 0;', '}', '',
    '/** Duplo clique: abre até o ângulo máximo da porta (campo "Abre até") ou fecha. */', 'function aoClicarDuasVezes() {',
    '  var max = (obj.anguloMax334 > 0 && obj.anguloMax334 <= 135) ? obj.anguloMax334 : 90;', '  var estaAberta = (obj.anguloAbertura || 0) > max / 2;', '  obj.anguloAbertura = estaAberta ? 0 : max;', '  obj.aberta = !estaAberta;', '}'].join('\n');
  function porScript(d) {
    const OS = window.ObjectStandard, antes = d.components;
    d.components = [];
    try { if (OS && OS.applyDefaultComponents) OS.applyDefaultComponents(d, 'porta'); } catch (e) { /* ignora */ }
    if (!temScript(d)) {
      const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Math.random().toString(36).slice(2, 9)), sid = uid('comp');
      d.components = [{ id: sid, type: 'Script', enabled: true, code: SCRIPT_RESERVA }, { id: uid('comp'), type: 'EventTrigger', enabled: true, events: [{ event: 'onDoubleClick', actions: [{ targetComponentId: sid, method: 'aoClicarDuasVezes', args: [] }] }] }];
    }
    d.components = (Array.isArray(antes) ? antes.filter((c) => c && c.type !== 'Script' && c.type !== 'EventTrigger') : []).concat(d.components);
    return d.components;
  }

  /* ─────────── janela de propriedades da Porta ─────────── */
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const d = (ctx._map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!d) return;
      if (!pn._pa334Obs) { pn._pa334Obs = new MutationObserver(() => queueMicrotask(rodar)); pn._pa334Obs.observe(pn, { childList: true }); }
      const assin = [d.id, temScript(d) ? 1 : 0].join('|'), atual = pn.querySelector('.pa334');
      if (atual && atual.dataset.assin === assin) { const s = atual.querySelector('.pa334-ang'); if (s && document.activeElement !== s) { s.max = maxDe(d); s.value = Math.round(anguloDe(d)); const t = atual.querySelector('.pa334-val'); if (t) t.textContent = Math.round(anguloDe(d)) + '°'; } return; }
      if (atual) atual.remove();
      const box = document.createElement('div'); box.className = 'map-panel-section pa334'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0';
      const mx = maxDe(d), ang = Math.min(mx, Math.round(anguloDe(d)));
      box.innerHTML = '<div class="map-panel-section-title">🚪 Abertura</div>'
        + '<label class="map-panel-field" title="Até onde a folha abre (útil quando há uma parede perto da maçaneta). Vale para o duplo clique, a tecla E, a caixa Aberta e os Scripts."><span>Abre até (°)</span><input type="number" class="pa334-max" min="5" max="135" step="1" value="' + mx + '"></label>'
        + '<label class="map-panel-field" title="Abertura da folha agora (anima no Ver em 3D)"><span>Abertura agora <b class="pa334-val">' + ang + '°</b></span><input type="range" class="pa334-ang" min="0" max="' + mx + '" step="1" value="' + ang + '" style="flex:1"></label>'
        + (temScript(d) ? '' : '<div class="map2d-toolctx-info" style="display:block;margin:4px 0">Esta porta está sem o Script de abrir/fechar (no 3D, E e duplo clique abrem e fecham mesmo assim).</div><button type="button" class="btn secondary sm pa334-script" style="margin:2px 0 4px">➕ Pôr o script de abrir/fechar (duplo clique)</button>');
      const ref = pn.querySelector('#porta-aberta'), lr = ref && ref.closest('label');
      if (lr && lr.parentNode) lr.parentNode.insertBefore(box, lr.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const salvar = (patch, label) => { copias(d.id).concat([d]).forEach((x) => Object.assign(x, patch)); try { ctx._saveMap && ctx._saveMap(label || 'Porta'); } catch (e) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true; };
      box.querySelector('.pa334-max').addEventListener('change', (e) => {
        const v = Math.max(5, Math.min(MAX361, Math.round(+e.target.value) || 90)); e.target.value = v;
        const a = Math.min(anguloDe(d), v), patch = { anguloMax334: v === 90 ? null : v }; if (anguloDe(d) > v) { patch.anguloAbertura = a; patch.aberta = a > 0; }
        salvar(patch, '🚪 Ângulo máximo da porta'); const s = box.querySelector('.pa334-ang'); s.max = v; s.value = Math.min(+s.value, v);
      });
      box.querySelector('.pa334-ang').addEventListener('input', (e) => {
        const v = Math.max(0, Math.min(maxDe(d), +e.target.value || 0)); box.querySelector('.pa334-val').textContent = v + '°';
        salvar({ anguloAbertura: v, aberta: v > 0 }, '🚪 Abertura da porta'); const ab = pn.querySelector('#porta-aberta'); if (ab) ab.checked = v > 0;
      });
      const bs = box.querySelector('.pa334-script'); if (bs) bs.addEventListener('click', () => {
        const comps = porScript(d); copias(d.id).forEach((x) => { if (x !== d) x.components = JSON.parse(JSON.stringify(comps)); });
        try { ctx._saveMap && ctx._saveMap('🚪 Script de abrir/fechar'); } catch (e) { /* ignora */ }
        try { Utils.toast('🚪 Script de abrir/fechar posto nesta porta (duplo clique no 3D).', { duration: 2400 }); } catch (e) { /* ignora */ }
        queueMicrotask(rodar);
      });
    });
  }
  (function tentar(n) { const ok = instalarMotor() & instalarInteracao(); if (!ok && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { rodar(); } catch (e) { /* ignora */ } }, 500);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.PortaAbertura334 = { maxDe, porScript, aplicarMaximo };
})();
