/* =====================================================================================================================
 * js/divisoria-desenho-2d.js — [341ª rodada, 11/11/2026] DESENHO 2D DA DIVISÓRIA COM BALCÃO (window.DivisoriaDesenho2D341)
 *
 * Pedido (verbatim): "Nas paredes do tipo 'Painel de fibra / naval' com o 'Balcão (T)' [...] deve haver um desenho 2D representativo."
 *
 * No 2D a divisória era só a linha da parede. Agora, por cima da linha (com zoom em que a espessura passe de ~3 px), aparecem:
 *   • os montantes (a cada módulo e nas pontas) como traços escuros atravessando a espessura;
 *   • o vidro (composição "Vidro (piso-teto)" e a parte de cima do balcão) como uma linha azul-clara no meio da espessura;
 *   • o BALCÃO (T): o tampo visto de cima — retângulo da largura da divisória + a profundidade de cada lado, no comprimento do balcão (início e
 *     comprimento dos campos; comprimento 0 = até o fim da parede), com a borda e uma linha no eixo da parede.
 * Medidas iguais às do 3D (js/divisorias.js). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PERFIL = 0.04;
  function desenhar(rd, ctx, walls) {
    const D = window.Divisorias; if (!D || !D.specDe) return;
    const z = rd.view.zoom;
    walls.forEach((w) => {
      if (!w || !w.divisoria) return; const s = D.specDe(w); if (!s) return;
      const esp = Math.max(0.02, +w.espessura || s.esp || 0.04); if (esp * z < 3) return;
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1, len = Math.hypot(dx, dy); if (len < 0.05) return;
      const a = rd.worldToScreen(w.x1, w.y1), b = rd.worldToScreen(w.x2, w.y2), L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 6) return;
      const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, k = L / len;   /* px por metro ao longo da parede (já com zoom e giro da vista) */
      const P = (t, n) => ({ x: a.x + ux * t * k - uy * n * k, y: a.y + uy * t * k + ux * n * k });   /* t ao longo, n para o lado (m) */
      ctx.save(); ctx.setLineDash([]);
      /* balcão (T): tampo visto de cima */
      const bl = s.balcao; let bA = len, bB = len;
      if (bl) { bA = Math.max(0, bl.inicio); bB = Math.min(len, bl.comp != null ? bl.inicio + bl.comp : len); }
      /* vidro: faixa inteira (piso-teto) ou só no trecho do balcão (vidro em cima) */
      const vidros = []; if (s.comp === 'vidro') vidros.push([0, len]); else if (bl && bB - bA > 0.05) vidros.push([bA, bB]);
      ctx.strokeStyle = 'rgba(150,215,240,0.95)'; ctx.lineWidth = Math.max(1, Math.min(3, 0.008 * z));
      vidros.forEach(([t0, t1]) => { const p0 = P(t0, 0), p1 = P(t1, 0); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); });
      /* montantes */
      const mod = s.modulo || 1.2, ts = [PERFIL / 2, len - PERFIL / 2];
      for (let t = Math.ceil(0.05 / mod) * mod; t < len - 0.05; t += mod) ts.push(t);
      if (bl && bB - bA > 0.05) [bA, bB].forEach((t) => { if (t > 0.05 && t < len - 0.05 && !ts.some((x) => Math.abs(x - t) < PERFIL)) ts.push(t); });
      ctx.fillStyle = '#' + ((s.corPerfil >>> 0) & 0xffffff).toString(16).padStart(6, '0');
      ts.forEach((t) => { const c = [P(t - PERFIL / 2, -(esp / 2 + 0.002)), P(t + PERFIL / 2, -(esp / 2 + 0.002)), P(t + PERFIL / 2, esp / 2 + 0.002), P(t - PERFIL / 2, esp / 2 + 0.002)]; ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill(); });
      if (bl && bB - bA > 0.05) {
        const t0 = Math.max(0, bA - 0.02), t1 = Math.min(len, bB + 0.02), m = esp / 2 + bl.prof;
        const c = [P(t0, -m), P(t1, -m), P(t1, m), P(t0, m)];
        ctx.fillStyle = 'rgba(214,201,170,0.85)'; ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = Math.max(1, Math.min(2, 0.006 * z));
        ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill(); ctx.stroke();
        /* eixo da divisória por baixo do tampo (tracejado) e o rótulo quando cabe */
        ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(60,50,30,0.8)'; ctx.lineWidth = 1; const e0 = P(t0, 0), e1 = P(t1, 0); ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.lineTo(e1.x, e1.y); ctx.stroke(); ctx.setLineDash([]);
        const larg = 2 * m * k; if (larg > 26 && (t1 - t0) * k > 70) { const pm = P((t0 + t1) / 2, 0); ctx.save(); ctx.translate(pm.x, pm.y); let ang = Math.atan2(uy, ux); if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI; ctx.rotate(ang); ctx.fillStyle = '#3b2f1c'; ctx.font = Math.round(Math.min(13, larg * 0.32)) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('balcão ' + Math.round(bl.altura * 100) + ' cm', 0, -larg * 0.25); ctx.restore(); }
      }
      ctx.restore();
    });
  }
  window.DivisoriaDesenho2D341 = { desenhar };
})();
