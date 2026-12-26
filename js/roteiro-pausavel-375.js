/* ============================================================================================================================================
 * js/roteiro-pausavel-375.js — [375ª rodada, lote I] PAUSAR O ROTEIRO GUIADO DOS MODOS DE ESTUDO (window.Roteiro375)
 *
 * Pedido literal: "Sobre o 'Roteiro guiado' (botão no topo à direito da janela), deve ser possível pausá-lo."
 *
 * Causa: cada estudo passava ao próximo passo com um setTimeout próprio; uma vez iniciado, só dava para pular passos ou fechar a janela.
 *
 * O que faz: um relógio de roteiro que PARA e CONTINUA de onde estava (guarda o tempo que faltava no passo). O mesmo botão do topo vira
 *   "⏸ Pausar roteiro" e depois "▶ Continuar roteiro"; na barra do roteiro entram ⏸/▶ e ■ (encerrar), com uma linha fina que mostra quanto
 *   falta do passo. A voz para no meio da frase e volta dali. Pausado, o desenho do estudo segue vivo: dá para mexer nos controles, trocar
 *   de aba e usar ◀ ▶ (o passo muda, e o roteiro continua pausado até ▶).
 *
 * Uso: Roteiro375.agendar(dono, fn, ms) no lugar do setTimeout; .cancelar(dono); .ligar(dono, { topo, barra, comecar, encerrar }).
 *   "dono" é qualquer objeto do estudo (um por janela).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Roteiro375) return;
  const REG = new WeakMap(), voz = () => window.speechSynthesis;
  const de = (dono) => { let r = REG.get(dono); if (!r) { r = { fn: null, resta: 0, total: 0, ini: 0, id: 0, pausado: false, ativo: false, lig: null }; REG.set(dono, r); } return r; };
  const falta = (r) => (r.pausado || !r.id ? r.resta : Math.max(0, r.resta - (performance.now() - r.ini)));
  function soltar(r) { r.id = 0; const f = r.fn; r.fn = null; r.resta = 0; if (f) f(); else pintar(r); }
  function andar(r) { clearTimeout(r.id); r.id = 0; if (!r.fn || r.pausado) return; r.ini = performance.now(); r.id = setTimeout(() => soltar(r), r.resta); }
  function agendar(dono, fn, ms) { const r = de(dono); clearTimeout(r.id); r.id = 0; r.fn = fn; r.resta = r.total = Math.max(0, ms); r.ativo = true; andar(r); pintar(r); }
  function calarPausa() { try { if (voz() && voz().paused) voz().resume(); } catch (e) { /* ignora */ } }
  /** fim do roteiro (ou janela fechada): zera o relógio e solta a voz do navegador, que ficaria muda nas próximas falas */
  function cancelar(dono) { const r = de(dono); clearTimeout(r.id); r.id = 0; r.fn = null; r.resta = 0; r.ativo = false; if (r.pausado) { r.pausado = false; try { voz() && voz().cancel(); } catch (e) { /* ignora */ } calarPausa(); } pintar(r); }
  function pausar(dono, on) {
    const r = de(dono); if (!r.ativo) return false; on = on == null ? !r.pausado : !!on; if (on === r.pausado) return r.pausado;
    if (on) { r.resta = falta(r); clearTimeout(r.id); r.id = 0; r.pausado = true; try { voz() && voz().pause(); } catch (e) { /* ignora */ } }
    else { r.pausado = false; calarPausa(); andar(r); }
    pintar(r); return r.pausado;
  }
  function css() {
    if (document.getElementById('css-rot375')) return; const s = document.createElement('style'); s.id = 'css-rot375';
    s.textContent = '.rot375{position:relative}.rot375-bt{flex:none}.rot375-l{position:absolute;left:0;bottom:0;height:2px;width:100%;background:#38bdf8;transform-origin:0 50%;pointer-events:none}.rot375.parado .rot375-l{background:#fbbf24}';
    document.head.appendChild(s);
  }
  function pintar(r) {
    const L = r.lig; if (!L) return; const t = L.topo, b = L.barra;
    if (t) { t.textContent = !r.ativo ? '▶ Roteiro guiado' : r.pausado ? '▶ Continuar roteiro' : '⏸ Pausar roteiro'; t.title = !r.ativo ? L.dica : r.pausado ? 'Continuar o roteiro de onde parou' : 'Pausar o roteiro neste passo (a voz também para; o desenho segue vivo para você mexer)'; t.setAttribute('aria-pressed', String(!!r.pausado)); }
    if (!b) return; css(); b.classList.add('rot375'); b.classList.toggle('parado', r.pausado); if (!r.ativo) { b.querySelectorAll('.rot375-bt, .rot375-l').forEach((x) => x.remove()); return; }
    let p = b.querySelector('[data-rot375="pausa"]');
    if (!p) {
      const bt = (k, tit) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'bt rot375-bt'; x.dataset.rot375 = k; x.title = tit; return x; };
      p = bt('pausa', ''); b.appendChild(p); if (!b.querySelector('[data-a="fimrot"]')) { const f = bt('fim', 'Encerrar o roteiro'); f.textContent = '■'; b.appendChild(f); f.onclick = (e) => { e.stopPropagation(); encerrar(L.dono); }; }
      p.onclick = (e) => { e.stopPropagation(); pausar(L.dono); }; const l = document.createElement('i'); l.className = 'rot375-l'; b.appendChild(l);
    }
    p.textContent = r.pausado ? '▶ Continuar' : '⏸ Pausar'; p.title = r.pausado ? 'Continuar de onde parou' : 'Pausar neste passo';
  }
  function encerrar(dono) { const r = de(dono), L = r.lig; cancelar(dono); try { voz() && voz().cancel(); } catch (e) { /* ignora */ } if (L && L.encerrar) L.encerrar(); }
  /** topo = botão "▶ Roteiro guiado"; barra = faixa do passo; comecar() inicia; encerrar() esconde a faixa */
  function ligar(dono, o) {
    const r = de(dono); r.lig = Object.assign({ dono, dica: (o.topo && o.topo.title) || 'O estudo explicado passo a passo' }, o);
    if (o.topo) o.topo.onclick = (e) => { e.stopPropagation(); if (r.ativo) pausar(dono); else o.comecar(); };
    const vivo = () => { const x = o.barra || o.topo; if (!x || !x.isConnected) { clearInterval(iv); return; } const l = o.barra && o.barra.querySelector('.rot375-l'); if (l && r.ativo) l.style.transform = 'scaleX(' + (r.total ? falta(r) / r.total : 0) + ')'; };
    const iv = setInterval(vivo, 200); pintar(r);
  }
  /** faixa própria, logo abaixo das abas, para os estudos em que o roteiro é uma aba (armário, papel e livro) */
  function barraEm(el, dono, aoFim) {
    css(); el.querySelectorAll(':scope > .rot375-faixa').forEach((x) => x.remove()); const b = document.createElement('div'); b.className = 'rot375-faixa';
    b.style.cssText = 'display:flex;gap:8px;align-items:center;padding:5px 12px;background:#0f172a;color:#e2e8f0;border-bottom:1px solid #1e293b;font-size:12.5px'; b.innerHTML = '<span style="flex:1"></span>';
    const abas = el.querySelector('.abas'); if (abas) abas.after(b); else el.prepend(b);
    ligar(dono, { barra: b, encerrar: aoFim });
    return { dizer(i, n, t) { b.firstChild.textContent = i + '/' + n + ' — ' + t; }, tirar() { cancelar(dono); b.remove(); } };
  }
  window.Roteiro375 = { barraEm, agendar, cancelar, pausar, encerrar, ligar, ativo: (d) => de(d).ativo, pausado: (d) => de(d).pausado, _falta: (d) => falta(de(d)) };
})();
