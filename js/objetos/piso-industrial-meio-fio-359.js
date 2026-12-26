/* js/objetos/piso-industrial-meio-fio-359.js — [359ª, lote E] OBJETOS NOVOS: PISO INDUSTRIAL (barras e chapas de verdade) E MEIO-FIO
 * (tipos 'piso-industrial' e 'meio-fio'; window.PisoIndustrialMeioFio359).
 *
 * Pedidos (verbatim): "Sobre o objeto Piso, deve ter pisos usados na indústria [...] implemente no nosso projeto como tipo de piso novo e como
 * textura." (as texturas estão em js/pisos-industriais-359.js) · "Sobre um novo objeto, o meio fio. Foto: 'meio fio de calçada.jpg'. Deve ser um
 * objeto à parte. No catálogo de objetos, apenas há a calçada."
 *
 * PISO INDUSTRIAL (Objetos › Estrutura) — Largura × Profundidade livres; modelos:
 *  • Grade eletrofundida 30 × 100 mm: barras portantes de 25 × 3 mm a cada 30 mm, travessas torcidas a cada 100 mm soldadas por cima e a
 *    moldura (barra chata) em volta — vazada de verdade (luz, água e óleo passam; vê-se o que está embaixo); 25 mm ou 40 mm de altura.
 *  • Chapa xadrez 1/4" (6,35 mm) · Chapa perfurada 3 mm (Ø 5 mm, vazada) · Chapa expandida (losango 50 × 25 mm, vazada) · Pranchas metálicas
 *    antiderrapantes de 24 cm com abas de 50 mm (furos repuxados) · Piso wall 40 mm (painel cimentício de mezanino).
 *  As chapas usam a textura em metros (ObjDet.texMetro): a mesma densidade em qualquer medida; as barras da grade viram uma malha só por material.
 * MEIO-FIO (Objetos › Cidade, junto da Calçada) — peças pré-moldadas de concreto em fila ao longo da Largura, com a junta de argamassa:
 *  • Guia padrão 100 × 15 × 30 cm (15 cm aparentes; topo de 12 cm com a quina da rua boleada e a face da rua inclinada) · Guia com sarjeta
 *    (sarjeta de 30 cm caindo para a guia) · Meio-fio de jardim 8 × 10 cm (o da foto: separa o canteiro da calçada, quase rente) · Guia
 *    rebaixada (entrada de garagem, 5 cm).
 *  • Painel "🧱 Meio-fio": comprimento da peça, junta (mm) e "Ação do tempo" (limo e sujeira mais fortes embaixo, como na foto).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;
  const PI359 = () => window.PisosIndustriais359;
  /* textura pronta (js/pisos-industriais-359.js) → material em metros */
  function chapa(c, k, ex) {
    const P = PI359(); if (!P || !OD.texMetro) return c.K.metal ? c.K.metal(0x9aa0a4) : c.K.plastico(0x9aa0a4);
    const tx = P.texturas(c.T, k), d = tx.d; return OD.texMetro(c, 'pi359_' + k, tx.map, d.mu, d.mv, Object.assign({ metalness: d.metal || 0, roughness: d.rough != null ? d.rough : 0.7 }, d.vazado ? { alphaTest: 0.5, side: c.T.DoubleSide } : {}, ex || {}));
  }
  const aco = (c, cor) => c.K.metal ? c.K.metal(cor || 0xaeb2b5) : c.K.plastico(cor || 0xaeb2b5);

  /* ─────────── piso industrial ─────────── */
  function grade(P, c, hBar) {
    const { W, D, T } = c, mat = aco(c, 0xb1b5b8), matT = aco(c, 0x9ea3a7), t = 0.003, passo = 0.03, passoT = 0.1, h = Math.min(hBar, c.H || hBar);
    const nB = Math.max(1, Math.floor((D - 0.006) / passo));
    for (let i = 0; i <= nB; i++) { const z = -D / 2 + 0.003 + i * ((D - 0.006) / nB); P.caixa(W - 0.006, h, t, 0, h / 2, z, mat, { semArred: true }); }
    const nT = Math.max(1, Math.floor(W / passoT)); for (let i = 0; i <= nT; i++) { const x = -W / 2 + 0.003 + i * ((W - 0.006) / nT); P.caixa(0.005, 0.005, D - 0.006, x, h - 0.0035, 0, matT, { semArred: true, rz: Math.PI / 4 }); }   /* [378ª] a barra torcida gira em torno do próprio comprimento (z); com rx ela ficava em pé, atravessando a grade a 45° */
    [[W, 0.003, 0, -D / 2 + 0.0015], [W, 0.003, 0, D / 2 - 0.0015]].forEach(([w, d, x, z]) => P.caixa(w, h, d, x, h / 2, z, mat, { semArred: true }));
    [-1, 1].forEach((s) => P.caixa(0.003, h, D, s * (W / 2 - 0.0015), h / 2, 0, mat, { semArred: true }));
    void T;
  }
  function placa(P, c, k, esp) { P.caixa(c.W, esp, c.D, 0, esp / 2, 0, chapa(c, k), { semArred: true }); }
  function pranchas(P, c) {
    const { W, D } = c, larg = 0.24, n = Math.max(1, Math.round(D / larg)), lw = D / n, aba = Math.min(0.05, (c.H || 0.05)), m = chapa(c, 'pranchaMetalica'), mA = aco(c, 0x8e9498);
    for (let i = 0; i < n; i++) { const z = -D / 2 + lw * (i + 0.5); P.caixa(W, 0.002, lw - 0.004, 0, aba - 0.001, z, m, { semArred: true }); [-1, 1].forEach((s) => P.caixa(W, aba, 0.002, 0, aba / 2, z + s * (lw / 2 - 0.003), mA, { semArred: true })); }
  }
  try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('piso-industrial', { rotulo: 'Piso industrial (grade, chapa xadrez, perfurada…)', categoria: 'estrutura', especial: false, perfil: { w: 1, d: 1, h: 0.025, y0: 0, color: 0xaeb2b5 }, icone: '<path d="M3 6h18v12H3z"/><path d="M6 6v12M9 6v12M12 6v12M15 6v12M18 6v12M3 12h18" opacity=".6"/>', build: () => true }); } catch (e) { /* ignora */ }
  OD.registrar('piso-industrial', {
    rotulo: 'Piso industrial (grade, chapa xadrez, perfurada, expandida, pranchas, piso wall)', padrao: 'grade25', icone: '🏭', naoApoio: false,
    modelos: {
      grade25: { rotulo: 'Grade eletrofundida 30 × 100 mm, barra 25 × 3 mm (vazada)', info: 'Passarelas, plataformas externas, escoamento de água e óleo; luz e ventilação passam', w: 1, d: 1, h: 0.025, build: (P, c) => grade(P, c, 0.025) },
      grade40: { rotulo: 'Grade eletrofundida 30 × 100 mm, barra 40 × 3 mm (vão maior)', info: 'Barra mais alta: vence vãos maiores entre as vigas', w: 1, d: 1, h: 0.04, build: (P, c) => grade(P, c, 0.04) },
      xadrez: { rotulo: 'Chapa xadrez 1/4" (6,35 mm) — antiderrapante', info: 'Superfície fechada: não deixa cair ferramentas; mezaninos, rampas, carrocerias', w: 1.2, d: 1, h: 0.00635, build: (P, c) => placa(P, c, 'chapaXadrez', c.H || 0.00635) },
      perfurada: { rotulo: 'Chapa perfurada 3 mm, furos Ø 5 mm (vazada)', info: 'Aderência e drenagem com menos peso: degraus, andaimes', w: 1, d: 1, h: 0.003, build: (P, c) => placa(P, c, 'chapaPerfurada', c.H || 0.003) },
      expandida: { rotulo: 'Chapa expandida, losango 50 × 25 mm (vazada)', info: 'Cortada e repuxada (sem perda de material): passarelas leves, degraus', w: 1, d: 1, h: 0.006, build: (P, c) => placa(P, c, 'chapaExpandida', c.H || 0.006) },
      pranchas: { rotulo: 'Pranchas metálicas antiderrapantes 24 cm (abas de 50 mm)', info: 'Módulos encaixáveis: porta-paletes, corredores elevados, manutenção', w: 2, d: 0.96, h: 0.05, build: (P, c) => pranchas(P, c) },
      wall: { rotulo: 'Piso wall 40 mm (painel cimentício, 120 × 250 cm)', info: 'Miolo de madeira com faces cimentícias: mezaninos e porta-paletes', w: 1.2, d: 2.5, h: 0.04, build: (P, c) => placa(P, c, 'pisoWall', c.H || 0.04) },
    },
  });

  /* ─────────── meio-fio ─────────── */
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function desConcreto(limo) { return (g, w, h) => { const r = rnd(359 + Math.round(limo * 10)); g.fillStyle = '#a9a69e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h * 0.08; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.08)'; g.fillRect(r() * w, r() * h, 1, 1); }
    for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, rr = w * (0.05 + r() * 0.2), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(90,88,80,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    if (limo > 0) for (let i = 0; i < 26 * limo; i++) { const x = r() * w, y = r() * h, rr = w * (0.03 + r() * 0.12), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(' + (r() < 0.6 ? '62,82,40' : '45,44,40') + ',' + (0.25 * limo + 0.1).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }; }
  /** perfil (z, y) da peça, z de trás (−) para a frente/rua (+) */
  function perfil(mod, D, H) {
    if (mod === 'jardim') { const c = Math.min(0.012, D / 4); return [[-D / 2, 0], [D / 2, 0], [D / 2, H - c], [D / 2 - c, H], [-D / 2 + c, H], [-D / 2, H - c]]; }
    if (mod === 'sarjeta') { const g = 0.15, top = 0.12, r = 0.015, zf = -D / 2 + g; return [[-D / 2, 0], [D / 2, 0], [D / 2, 0.08], [zf + 0.02, 0.05], [zf, 0.05], [-D / 2 + top + 0.004, H - r * 0.3], [-D / 2 + top - r, H], [-D / 2, H]]; }
    const top = Math.min(0.12, D * 0.8), r = 0.015; return [[-D / 2, 0], [D / 2, 0], [D / 2, 0.02], [-D / 2 + top + 0.006, H - r * 0.4], [-D / 2 + top - r * 0.6, H], [-D / 2, H]];
  }
  function meioFio(P, c, mod) {
    const { W, D, H, T, obj } = c, o = obj || {}, comp = Math.max(0.2, (+o.pecaComp359 || 100) / 100), j = Math.max(0, Math.min(0.03, (o.junta359 != null && o.junta359 !== '' && Number.isFinite(+o.junta359) ? +o.junta359 : 8) / 1000)), limo = Math.max(0, Math.min(1, (+o.limo359 || 0) / 100));
    const mat = OD.texMetro ? OD.texMetro(c, 'meiofio359_' + Math.round(limo * 10), desConcreto(limo), 0.5, 0.5, { roughness: 0.92 }) : c.K.plastico(0xa9a69e);
    const matJ = c.K.plastico ? c.K.plastico(0x6f6b62) : mat;
    const pts = perfil(mod, D, H), sh = new T.Shape(pts.map(([z, y]) => new T.Vector2(-z, y)));
    const n = Math.max(1, Math.round(W / comp)), L = W / n;
    for (let i = 0; i < n; i++) { const x0 = -W / 2 + i * L + (i ? j / 2 : 0), len = L - (i ? j / 2 : 0) - (i < n - 1 ? j / 2 : 0); P.extrudar(sh, Math.max(0.01, len), x0, 0, 0, mat, { ry: Math.PI / 2 }); if (i < n - 1 && j > 0) P.extrudar(sh, j, x0 + len, -0.004, 0, matJ, { ry: Math.PI / 2 }); }
  }
  function painel(obj) {
    const v = (x, d) => (x == null || x === '' ? d : x);
    return '<div class="map-panel-section"><div class="map-panel-section-title">🧱 Meio-fio</div>'
      + '<div style="display:flex;gap:6px"><label class="map-panel-field" style="flex:1" title="Comprimento de cada peça pré-moldada (100 cm é o padrão); as peças se ajustam para fechar a Largura"><span>Peça (cm)</span><input type="text" inputmode="decimal" id="mf359-comp" value="' + v(obj.pecaComp359, 100) + '"></label>'
      + '<label class="map-panel-field" style="flex:1" title="Junta de argamassa entre as peças"><span>Junta (mm)</span><input type="text" inputmode="decimal" id="mf359-junta" value="' + v(obj.junta359, 8) + '"></label></div>'
      + '<label class="map-panel-field" title="Limo e sujeira: manchas verdes e escuras no concreto"><span>Ação do tempo: <b id="mf359-limo-v">' + v(obj.limo359, 0) + '%</b></span><input type="range" min="0" max="100" step="5" id="mf359-limo" value="' + v(obj.limo359, 0) + '"></label>'
      + '<div style="font-size:11px;opacity:.75">A Largura é o comprimento da fila de peças; a Profundidade, a largura da guia; a Altura, a parte aparente. A face da rua (frente) fica do lado +Z do objeto.</div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s), num = (el) => parseFloat(String(el.value).replace(',', '.'));
    const c = q('#mf359-comp'); if (c) c.addEventListener('change', () => { const x = num(c); if (Number.isFinite(x) && x >= 20) salvar({ pecaComp359: x }); });
    const jj = q('#mf359-junta'); if (jj) jj.addEventListener('change', () => { const x = num(jj); if (Number.isFinite(x) && x >= 0) salvar({ junta359: Math.min(30, x) }); });
    const l = q('#mf359-limo'); if (l) { l.addEventListener('input', () => { const b = q('#mf359-limo-v'); if (b) b.textContent = l.value + '%'; }); l.addEventListener('change', () => salvar({ limo359: +l.value })); }
  }
  const ICONE = '<path d="M2 16h20"/><path d="M3 16v-5h6v5M9 16v-5h6v5M15 16v-5h6v5" opacity=".7"/><path d="M2 20h20" opacity=".4"/>';
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('meio-fio', { rotulo: 'Meio-fio (guia de concreto)', categoria: 'cidade', especial: false, perfil: { w: 3, d: 0.15, h: 0.15, y0: 0, color: 0xa9a69e }, icone: ICONE, build: () => true });
  OD.registrar('meio-fio', {
    rotulo: 'Meio-fio (guia de concreto pré-moldada)', padrao: 'guia', icone: '🧱', painelExtra: painel, wireExtra: wire,
    modelos: {
      guia: { rotulo: 'Guia padrão 100 × 15 × 30 cm (15 cm aparentes)', info: 'Topo de 12 cm, quina da rua boleada e face da rua inclinada', w: 3, d: 0.15, h: 0.15, build: (P, c) => meioFio(P, c, 'guia') },
      sarjeta: { rotulo: 'Guia com sarjeta (30 cm)', info: 'A sarjeta cai para a guia e leva a água da chuva até a boca de lobo', w: 3, d: 0.45, h: 0.15, build: (P, c) => meioFio(P, c, 'sarjeta') },
      jardim: { rotulo: 'Meio-fio de jardim 8 × 10 cm (separa o canteiro da calçada)', info: 'Quase rente, quinas chanfradas', w: 3, d: 0.08, h: 0.1, build: (P, c) => meioFio(P, c, 'jardim') },
      rebaixada: { rotulo: 'Guia rebaixada (entrada de garagem, 5 cm)', info: 'Rebaixo para a entrada de veículos', w: 3, d: 0.15, h: 0.05, build: (P, c) => meioFio(P, c, 'guia') },
    },
  });
  window.PisoIndustrialMeioFio359 = { perfil, chapa };
})();
