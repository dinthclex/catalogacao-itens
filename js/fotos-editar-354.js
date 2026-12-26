/* js/fotos-editar-354.js — [354ª] "Mapa" › "Fotos": botões Editar (medida, traço guia, texto) e Mover/Editar (marcação de patrimônio).
 *
 * Pedido (verbatim): "Em 'Mapa'->'Fotos', no botão lateral direito, além de ter 'Adicionar', 'Apagar', 'Reposicionar pontas' e 'Ocultar', deve ter,
 * também, Editar. Tanto para a 'Medidas' como para o 'Traço guia'. O 'Editar' deve permitir redefinir o texto que fica guardado na medida ou traço
 * guia. No botão 'Marcações de patrimônio', além de 'Adicionar orb', 'Apagar orb' e 'Ocultar', deve ter, também, 'Mover' e 'Editar' (para
 * redefinir o número de patrimônio). No botão 'Texto', deve ter, também, o 'Editar', além dos que já tem."
 *
 * Como funciona: cada botão liga um modo de UM toque (como o "Apagar"): o próximo toque na foto escolhe a medida/traço/orb/texto sob ele.
 *   • ✏️ Editar medida → caixa com o texto atual da medida (o valor que aparece na reta); ✏️ Editar traço → texto do traço guia (novo: aparece
 *     no meio da linha, como o da medida);
 *   • ↔ Mover orb → toque no orb e depois no lugar novo; ✏️ Editar orb → a mesma lista de patrimônios do "Adicionar orb";
 *   • ✏️ Editar texto → caixa com o texto atual do bloco de texto da foto.
 * Tudo grava na foto (DB.saveAmbientePhoto, pelo _persistCurrent da tela) e redesenha. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, o); } catch (e) { /* ignora */ } };
  const pedir = (msg, val) => (window.PedirTexto352 && PedirTexto352.pedir ? PedirTexto352.pedir(msg, val || '') : Promise.resolve(window.prompt(msg, val || '')));
  const ST = { modo: null, orbMovendo: null };
  const ROT = { medida: '✏️ Editar medida: toque numa medida da foto.', traco: '✏️ Editar traço guia: toque num traço da foto.', orbMover: '↔ Mover orb: toque no orb e depois no lugar novo.', orbEditar: '✏️ Editar orb: toque no orb para trocar o patrimônio.', texto: '✏️ Editar texto: toque num texto da foto.' };
  function botao(cont, id, txt, titulo, modo) {
    if (!cont || cont.querySelector('#' + id)) return;
    const b = document.createElement('button'); b.className = 'icon-btn'; b.id = id; b.type = 'button'; b.textContent = txt; b.title = titulo;
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation(); ST.modo = ST.modo === modo ? null : modo; ST.orbMovendo = null;
      /* [362ª] Mover/Editar orb e Adicionar/Apagar orb são exclusivos: ligar um destes desliga os da tela */
      const ap = window.AmbientePhotos;
      if (ST.modo && ap && (ap._placingOrb || ap._deletingOrb) && !ap._pendingOrbItemId) { ap._placingOrb = false; ap._deletingOrb = false; const ov = ap._overlayEl; if (ov) { ov.querySelector('#ambphotos-mode-orb')?.classList.remove('active'); ov.querySelector('#ambphotos-mode-del')?.classList.remove('active'); } }
      marcar(); if (ST.modo) toast(ROT[modo], { duration: 3200 });
    });
    cont.appendChild(b);
  }
  function marcar() { [['ambphotos-medida-edit354', 'medida'], ['ambphotos-traco-edit354', 'traco'], ['ambphotos-orb-mover354', 'orbMover'], ['ambphotos-orb-edit354', 'orbEditar'], ['ambphotos-texto-edit354', 'texto']].forEach(([id, m]) => { const b = document.getElementById(id); if (b) b.classList.toggle('active', ST.modo === m); }); }
  function montar() {
    const ap = window.AmbientePhotos, ov = ap && ap._overlayEl; if (!ov || !ov.isConnected) { ST.modo = null; return; }
    botao(ov.querySelector('#ambphotos-medida-controls'), 'ambphotos-medida-edit354', '✏️ Editar medida', 'Editar: toque numa medida da foto para trocar o texto (valor) dela', 'medida');
    botao(ov.querySelector('#ambphotos-traco-controls'), 'ambphotos-traco-edit354', '✏️ Editar traço guia', 'Editar: toque num traço guia da foto para dar ou trocar o texto dele (aparece no meio da linha)', 'traco');
    const orbAdd = ov.querySelector('#ambphotos-mode-orb'), orbBox = orbAdd && orbAdd.parentElement;
    botao(orbBox, 'ambphotos-orb-mover354', '↔ Mover orb', 'Mover: toque num orb e depois no lugar novo da foto', 'orbMover');
    botao(orbBox, 'ambphotos-orb-edit354', '✏️ Editar orb', 'Editar: toque num orb para trocar o patrimônio associado a ele', 'orbEditar');
    const apT = ov.querySelector('[data-ferr="apagarT"]'), rowT = apT && apT.parentElement; botao(rowT, 'ambphotos-texto-edit354', '✏️ Editar texto', 'Editar: toque num texto da foto para trocar o que está escrito', 'texto');
    /* [362ª] "Os botões 'Mover orb' e 'Editar orb' devem ser exibidos apenas quando o botão lateral 'Marcações de patrimônios' estiver ativo." */
    const vis = !!ap._marcacoesPatrimonioVisiveis;
    ['ambphotos-orb-mover354', 'ambphotos-orb-edit354'].forEach((id) => { const b = ov.querySelector('#' + id); if (b) b.classList.toggle('hidden', !vis); });
    if (!vis && /^orb/.test(ST.modo || '')) { ST.modo = null; ST.orbMovendo = null; marcar(); }
    const cv = ov.querySelector('#ambphotos-canvas'); if (cv && !cv._edit354) { cv._edit354 = true; cv.addEventListener('click', (e) => aoTocar(ap, cv, e), true); }
    if (ap._drawTraco && !ap._drawTraco._t354) { const d0 = ap._drawTraco; ap._drawTraco = function (traco, o) { const r = d0.apply(this, arguments); try { if (traco && traco.texto && !(o && o.draft)) rotuloTraco(this, traco); } catch (er) { /* ignora */ } return r; }; ap._drawTraco._t354 = true; }
  }
  function rotuloTraco(ap, t) {
    const ctx = ap._ctx || (ap._canvas && ap._canvas.getContext('2d')); if (!ctx || !t.a || !t.b) return;
    const A = ap.worldToScreen(t.a.xNorm * ap._imgW, t.a.yNorm * ap._imgH), B = ap.worldToScreen(t.b.xNorm * ap._imgW, t.b.yNorm * ap._imgH), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    const k = ap._canvas.width / (ap._canvas.getBoundingClientRect().width || ap._canvas.width); ctx.save(); ctx.font = '600 ' + Math.round(13 * k) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(t.texto).width + 10 * k; ctx.fillStyle = 'rgba(15,23,42,.8)'; ctx.fillRect(mx - w / 2, my - 10 * k, w, 20 * k); ctx.fillStyle = '#fde68a'; ctx.fillText(t.texto, mx, my); ctx.restore();
  }
  function xy(ap, cv, e) { const r = cv.getBoundingClientRect(); return { sx: (e.clientX - r.left) * (cv.width / r.width), sy: (e.clientY - r.top) * (cv.height / r.height) }; }
  async function salvar(ap) { try { await ap._persistCurrent(); } catch (e) { console.warn('[354ª] fotos', e); } try { if (ap._resolveOrbLabels && ap._current) await ap._resolveOrbLabels(ap._current); } catch (e) { /* ignora */ } try { ap.render(); } catch (e) { /* ignora */ } }
  async function aoTocar(ap, cv, e) {
    if (!ST.modo || !ap._current) return;
    if (ap._suppressNextClick) return;   /* [362ª] foi arraste/pinça (a foto agora se move em todos os modos): o clique principal consome a trava */
    e.stopImmediatePropagation(); e.preventDefault(); const { sx, sy } = xy(ap, cv, e), m = ST.modo;
    if (m === 'medida') {
      const md = ap._hitTestMedidaAny ? ap._hitTestMedidaAny(sx, sy) : null; if (!md) { toast('Nenhuma medida ali perto — toque mais em cima da reta.', { type: 'warn' }); return; }
      const v = await pedir('Texto da medida:', md.valor); if (v == null) return; md.valor = String(v); await salvar(ap); toast('✏️ Medida atualizada.'); ST.modo = null; marcar(); return;
    }
    if (m === 'traco') {
      const t = ap._hitTestTracoLine ? ap._hitTestTracoLine(sx, sy) : null; if (!t) { toast('Nenhum traço ali perto — toque mais em cima da linha.', { type: 'warn' }); return; }
      const v = await pedir('Texto do traço guia (vazio = sem texto):', t.texto); if (v == null) return; if (String(v).trim()) t.texto = String(v); else delete t.texto; await salvar(ap); toast('✏️ Traço guia atualizado.'); ST.modo = null; marcar(); return;
    }
    if (m === 'orbEditar') {
      const o = ap._hitTestOrb ? ap._hitTestOrb(sx, sy) : null; if (!o) { toast('Nenhum orb ali perto — toque mais em cima do ponto.', { type: 'warn' }); return; }
      const id = ap._pickItem ? await ap._pickItem() : null; if (!id) return; o.itemId = id; await salvar(ap); toast('✏️ Orb associado ao novo patrimônio.'); ST.modo = null; marcar(); return;
    }
    if (m === 'orbMover') {
      if (!ST.orbMovendo) { const o = ap._hitTestOrb ? ap._hitTestOrb(sx, sy) : null; if (!o) { toast('Toque em cima de um orb para escolher qual mover.', { type: 'warn' }); return; } ST.orbMovendo = o; toast('Agora toque no lugar novo do orb.', { duration: 2500 }); return; }
      const w = ap.screenToWorld(sx, sy); ST.orbMovendo.xNorm = Math.max(0, Math.min(1, w.x / ap._imgW)); ST.orbMovendo.yNorm = Math.max(0, Math.min(1, w.y / ap._imgH)); ST.orbMovendo = null; await salvar(ap); toast('↔ Orb movido.'); ST.modo = null; marcar(); return;
    }
    if (m === 'texto') {
      const lst = (ap._current.anotacoes284 || []).filter((a) => a && a.tipo === 'texto'); if (!lst.length) { toast('Esta foto não tem textos.', { type: 'warn' }); return; }
      const w = ap.screenToWorld(sx, sy), nx = w.x / ap._imgW, ny = w.y / ap._imgH; let best = null, bd = 0.06;
      lst.forEach((a) => { const p0 = Array.isArray(a.pts) && a.pts[0], ax = p0 ? +p0[0] : +a.xNorm, ay = p0 ? +p0[1] : +a.yNorm; if (!Number.isFinite(ax)) return; const larg = Math.min(0.5, String(a.texto || '').length * 0.012 + 0.03); const dx = nx < ax ? ax - nx : (nx > ax + larg ? nx - ax - larg : 0), d = Math.hypot(dx, ny - ay - 0.01); if (d < bd) { bd = d; best = a; } });   /* o texto começa no ponto (canto de cima à esquerda) */
      if (!best) { toast('Nenhum texto ali perto — toque em cima do texto.', { type: 'warn' }); return; }
      const campo = best.texto != null ? 'texto' : best.conteudo != null ? 'conteudo' : 'txt';
      const v = await pedir('Texto:', best[campo]); if (v == null) return; best[campo] = String(v); await salvar(ap); toast('✏️ Texto atualizado.'); ST.modo = null; marcar();
    }
  }
  setInterval(montar, 600);
  window.FotosEditar354 = { ST, montar, marcar };
})();
