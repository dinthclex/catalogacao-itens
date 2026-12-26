/* ============================================================================================================================================
 * js/memoria-gpu-375.js — [375ª rodada, lote A] TEXTURAS QUE FICAVAM PRESAS NA PLACA DE VÍDEO (window.MemoriaGPU375)
 *
 * Pedido (verbatim): "Está ocupando 2995 MB de RAM" (com a Galeria do catálogo aberta) e "identificar o porquê de ficar dando umas travadas no
 * simples andar para a frente em um cenário que está vazio".
 *
 * Causa medida: os materiais do catálogo (madeira, metal, tecido…) são guardados e reaproveitados, e por isso o descarte de uma cena não mexe
 * neles. Na Galeria, um único motor 3D desenha centenas de cenas seguidas: cada objeto deixava as texturas dele na placa (568 texturas em 40 s de
 * Galeria) e o renderizador é o mesmo do Ver em 3D — o cenário vazio era desenhado com a memória da placa cheia do que a Galeria usou antes.
 *
 * Também: a fila de aquecimento da placa segurava as malhas de todas as cenas já desenhadas pela Galeria (~80 MB em 25 s).
 *
 * O que faz: ao trocar de cena, as texturas da cena anterior que a nova não usa entram numa lista; passando de 96, as mais antigas saem da placa
 * (texture.dispose()). A imagem continua guardada na página: se o objeto voltar, o three.js envia a textura outra vez.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.MemoriaGPU375) return;
  const LIMITE = 96, est = { liberadas: 0 };
  function texturasDe(raiz) {
    const s = new Set(), pega = (m) => { if (!m) return; for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture) s.add(v); } };
    if (raiz) raiz.traverse((o) => { const m = o.material; if (Array.isArray(m)) m.forEach(pega); else pega(m); if (o.customDepthMaterial) pega(o.customDepthMaterial); });
    return s;
  }
  /* listas "do que está vivo" dos objetos animados (caixinha de música, pessoas com esqueleto, teatro…): quem saiu da cena só era retirado pelo
     relógio do Ver em 3D; com a Galeria aberta ele não roda e as listas só cresciam. Aqui sai quem não está mais em cena nenhuma. */
  const NOMES = /^(RTS?|VIVOS)$/; let regs = null, nTroca = 0;
  function registros() {
    if (regs) return regs; regs = [];
    Object.keys(window).forEach((k) => { let v; try { v = window[k]; } catch (e) { return; } if (!v || typeof v !== 'object' || v === window || v.nodeType) return; Object.keys(v).forEach((j) => { if (!NOMES.test(j)) return; const c = v[j]; if (c instanceof Set || c instanceof Map) regs.push(c); }); });
    return regs;
  }
  function limparRegistros() {
    let n = 0; const solto = (x) => { const g = x && (x.isObject3D ? x : (x.g && x.g.isObject3D ? x.g : (x.x && x.x.isObject3D ? x.x : null))); if (!g) return false; let r = g; while (r.parent) r = r.parent; return !r.isScene; };
    registros().forEach((c) => c.forEach((v, k) => { if (solto(v)) { c.delete(c instanceof Map ? k : v); n++; } })); return n;
  }
  function gancho(k) {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype.setScene) { if (k < 300) setTimeout(() => gancho(k + 1), 100); return; }
    if (E.prototype._mem375) return; E.prototype._mem375 = true;
    const s0 = E.prototype.setScene, d0 = E.prototype.dispose;
    E.prototype.setScene = function () {
      let velhas = null; try { if (this._group && this._group.children.length) velhas = texturasDe(this._group); } catch (e) { /* ignora */ }
      const r = s0.apply(this, arguments);
      /* a fila do "aquecer a placa" (desempenho.js) guardava os nós de TODAS as cenas anteriores (malhas inteiras presas na memória da página) */
      try { const A = this._aq292; if (A) { const viva = (n) => n && n.parent; A.fila = A.fila.filter(viva); A.prio = A.prio.filter(viva); A.seg = A.seg.filter((e) => viva(e.n)); } } catch (e) { /* ignora */ }
      try {
        const L = this._tx375 || (this._tx375 = new Set()); if (velhas) velhas.forEach((t) => { L.delete(t); L.add(t); });
        if (L.size > LIMITE) { const uso = texturasDe(this._group); for (const t of L) { if (L.size <= LIMITE / 2) break; if (uso.has(t)) continue; L.delete(t); t.dispose(); est.liberadas++; } }
      } catch (e) { /* ignora */ }
      try { if (++nTroca % 8 === 0) limparRegistros(); } catch (e) { /* ignora */ }
      return r;
    };
    E.prototype.dispose = function () { const L = this._tx375; const r = d0.apply(this, arguments); this._aq292 = null; this._prov295 = null; if (L) { L.forEach((t) => { try { t.dispose(); est.liberadas++; } catch (e) { /* ignora */ } }); this._tx375 = null; }
      /* o motor fechado continua citado por alguns módulos: solta as listas dele (malhas clicáveis, partes móveis, níveis de detalhe…) */
      try { Object.keys(this).forEach((k) => { const v = this[k]; if (v instanceof Set || v instanceof Map) v.clear(); else if (Array.isArray(v) && v.length && v[0] && typeof v[0] === 'object') this[k] = []; }); } catch (e) { /* ignora */ }
      setTimeout(limparRegistros, 0); return r; };
  }
  gancho(0);
  window.MemoriaGPU375 = { est, limparRegistros, registros };
})();
