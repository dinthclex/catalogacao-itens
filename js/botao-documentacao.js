/* =====================================================================================================================
 * js/botao-documentacao.js — [314ª rodada, 31/10/2026] BOTÃO "📖 Documentação" EM TODA JANELA DE PROPRIEDADES (window.BotaoDocumentacao).
 *
 * Pedido verbatim: "Agora, todo o objeto, na sua janela de propriedades, deve ter um botão para acessar a sua documentação. Atualmente, apenas
 * alguns bjetos tinham este botão de acesso a documentação dele."
 *
 *  • 2D: depois de qualquer MapView._openPanel (objeto, parede, porta, janela, texto, pino de item…), o painel ganha, no topo, o botão
 *    "📖 Documentação" do elemento selecionado (o tipo do objeto; parede → "parede", porta → "porta", janela → "janela", texto → "texto").
 *  • 3D: os cartões do Modo Edição (objeto, parede, porta/janela) ganham o mesmo botão.
 *  • Abre ObjDocs.abrir(tipo) — a janela de documentação (textos, ficha, renders na hora, modelos e a apresentação).
 *  • Painéis que já tinham o próprio botão (Medida: #md-doc) não ganham outro.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ROT = '📖 Documentação';
  const css = () => {
    if (document.getElementById('bdoc-css')) return; const s = document.createElement('style'); s.id = 'bdoc-css';
    s.textContent = '.bdoc314{display:flex;justify-content:flex-end;margin:2px 0 6px}.bdoc314 button{font-size:12px;padding:3px 10px;border-radius:6px;cursor:pointer}'
      + '.flashcard3d-overlay .bdoc314{justify-content:center;margin:6px 0}';
    document.head.appendChild(s);
  };
  function nome(tipo) { try { return (window.ObjDocs && ObjDocs.dados && (ObjDocs.dados(tipo) || {}).rotulo) || tipo; } catch (e) { return tipo; } }
  function botao(tipo, inst) {
    css();
    const d = document.createElement('div'); d.className = 'bdoc314'; d.dataset.tipo = tipo;
    d.innerHTML = '<button type="button" class="btn secondary sm" title="Abrir a documentação de &quot;' + String(nome(tipo)).replace(/"/g, '&quot;') + '&quot;: o que é, como usar, medidas e referências, ficha técnica, renders, modelos e a apresentação">' + ROT + '</button>';
    d.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); abrir(tipo, d._inst); });
    d._inst = inst || null;   /* [375ª D] o elemento do mapa: a documentação abre com o modelo DELE */
    ['pointerdown', 'mousedown'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
    return d;
  }
  function abrir(tipo, inst) {
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    if (window.ObjDocs && ObjDocs.abrir) ObjDocs.abrir(tipo, inst || null);
    else if (window.Utils && Utils.toast) Utils.toast('Documentação indisponível nesta versão do app.', { type: 'warn' });
  }
  /** põe o botão no painel (uma vez), logo depois do cabeçalho */
  function inserir(painel, tipo, inst) {
    if (!painel || !tipo) return false;
    if (painel.querySelector('.bdoc314, #md-doc')) { const b = painel.querySelector('.bdoc314'); if (b && b.dataset.tipo !== tipo) b.replaceWith(botao(tipo, inst)); else if (b) b._inst = inst || null; return true; }
    const cab = painel.querySelector('.map-panel-head, .map2d-props-head, h3, h4, .panel-head');
    const el = botao(tipo, inst);
    if (cab && cab.parentElement === painel) cab.insertAdjacentElement('afterend', el);
    else if (cab) cab.insertAdjacentElement('afterend', el);
    else painel.insertBefore(el, painel.firstChild);
    return true;
  }
  /** tipo do elemento selecionado no 2D */
  function inst2D(mv) {
    const m = mv && mv._map; if (!m) return null; const ach = (arr, id, kind) => { const r = id != null && (m[arr] || []).find((x) => x && x.id === id); return r ? { kind, ref: r } : null; };
    return ach('objects', mv._selectedObjectId, 'object') || (mv._selectedWallId ? null : ach('portas', mv._selectedDoorId, 'porta') || ach('janelas', mv._selectedWindowId, 'janela'));
  }
  function tipo2D(mv) {
    const m = mv && mv._map; if (!m) return null;
    const ach = (arr, id) => (id != null ? (m[arr] || []).find((x) => x && x.id === id) : null);
    if (mv._selectedObjectId) { const o = ach('objects', mv._selectedObjectId); if (o) return o.tipo; }
    if (mv._selectedWallId && ach('walls', mv._selectedWallId)) return 'parede';
    if (mv._selectedDoorId && ach('portas', mv._selectedDoorId)) return 'porta';
    if (mv._selectedWindowId && ach('janelas', mv._selectedWindowId)) return 'janela';
    if (mv._selectedTextId && ach('textos', mv._selectedTextId)) return 'texto';
    if (mv._selectedItemPinId) return 'itemPin';
    return null;
  }
  function instalar2D() {
    const MV = window.MapView; if (!MV || typeof MV._openPanel !== 'function') return false; if (MV._openPanel._bdoc) return true;
    const f0 = MV._openPanel;
    MV._openPanel = function () {
      const r = f0.apply(this, arguments);
      try { const t = tipo2D(this); if (t && t !== 'itemPin') inserir(this._panelEl, t, inst2D(this)); } catch (e) { /* ignora */ }
      return r;
    };
    MV._openPanel._bdoc = true; return true;
  }
  function instalar3D() {
    const V = window.View3D; if (!V) return false; if (V._bdoc) return true; V._bdoc = true;
    const emb = (nome, tipoDe, instDe) => {
      const f0 = V[nome]; if (typeof f0 !== 'function') return;
      V[nome] = function () {
        const r = f0.apply(this, arguments);
        const fazer = () => { try { const t = tipoDe.apply(this, arguments_); const card = this._container && this._container.querySelector('.flashcard3d-overlay'); if (t && card) inserir(card, t, instDe ? instDe.apply(this, arguments_) : null); } catch (e) { /* ignora */ } };
        const arguments_ = arguments;
        if (r && typeof r.then === 'function') r.then(fazer, () => {}); else fazer();
        return r;
      };
    };
    emb('_showObjectCard3D', (obj) => obj && obj.tipo, (obj) => obj && { kind: 'object', ref: obj });
    emb('_showParedeCard3D', () => 'parede');
    emb('_showAberturaCard3D', (hit) => (hit && hit.type === 'janela' ? 'janela' : 'porta'), function (hit) { const k = hit && hit.type === 'janela' ? 'janela' : 'porta', m = this._map, r = (hit && hit.ref) || (m && (m[k === 'janela' ? 'janelas' : 'portas'] || []).find((x) => hit && x.id === hit.id)); return r ? { kind: k, ref: r } : null; });
    return true;
  }
  function tentar() { const a = instalar2D(), b = instalar3D(); return a && b; }
  if (!tentar()) { const t = setInterval(() => { if (tentar()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 30000); }
  window.BotaoDocumentacao = { abrir, inserir, tipo2D };
})();
