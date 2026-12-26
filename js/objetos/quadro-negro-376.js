/* =====================================================================================================================
 * js/objetos/quadro-negro-376.js — [376ª] QUADRO NEGRO E GIZ COLORIDO (window.QuadroNegro376).
 *
 * Pedido: "Deve ter um quadro negro, como as mesmas características, porém tendo o desenho e escrita com giz colorido."
 *
 * Modelos: quadro negro de ardósia com moldura de madeira (120 × 90), quadro verde de sala de aula (300 × 120), cavalete de madeira de duas faces
 * abertas em A (60 × 80) e lousa de mão (30 × 21). Giz avulso (9 mm × 8 cm) em oito cores e a caixa com os oito. O modo de desenho, o traço pela
 * mira e a camada de escrita são os de js/objetos/quadro-escrita.js. Poucos polígonos (120 a 420 por quadro).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet, QE = window.QuadroEscrita281; if (!OD || !QE) return; const PI = Math.PI;
  const CORES = { branco: ['branco', '#f4f2ea'], amarelo: ['amarelo', '#f6e27a'], rosa: ['rosa', '#f3a6b6'], azul: ['azul', '#8fc7ee'], verde: ['verde', '#a6d99a'], laranja: ['laranja', '#f0a868'], lilas: ['lilás', '#c3a6e6'], vermelho: ['vermelho', '#e2695f'] }, ORDEM = Object.keys(CORES), hex = (c) => parseInt(c.slice(1), 16);
  const FUNDO = { negro: ['Negro (ardósia)', '#23292b'], verde: ['Verde escolar', '#2c5140'], azul: ['Azul-escuro', '#24384e'] };
  const PAD = { negro120: 'negro', verde300: 'verde', cavalete: 'negro', lousa: 'negro' };
  const fundoDe = (o) => (FUNDO[o && o.fundo376] ? o.fundo376 : PAD[OD.modeloDe(o)] || 'negro'), corDe = (o) => FUNDO[fundoDe(o)][1];
  function pedra(c) { const id = fundoDe(c.obj), cor = FUNDO[id][1]; return c.K.textura('qnegro376' + id, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 40 + r() * 110, m = g.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, 'rgba(235,235,225,' + (0.02 + r() * 0.035) + ')'); m.addColorStop(1, 'rgba(235,235,225,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, 2 * q, 2 * q); } }, 512, 384, { roughness: 0.94 }); }   /* o resto de pó espalhado pelo apagador */
  const giz = (P, K, cor, x, y, z, comp, ry) => P.cil(0.0045, 0.0045, comp || 0.08, x, y, z, K.plastico(hex(CORES[cor][1]), 0.95), { rz: PI / 2, ry: ry || 0, seg: 8 });
  function parede(P, c, sala) {
    const { K, W, H } = c, mad = sala ? K.metal(0xb9bec4, 0.4) : K.madeira(0x7a4f2b), m = sala ? 0.03 : 0.045; P.caixa(W - m * 1.4, H - m * 1.4, 0.012, 0, H / 2, 0, pedra(c), { parte: 'superficie' });
    [[H - m / 2], [m / 2]].forEach(([y]) => P.caixa(W, m, 0.024, 0, y, 0.002, mad)); [-1, 1].forEach((s) => P.caixa(m, H - m * 2, 0.024, s * (W / 2 - m / 2), H / 2, 0.002, mad));
    const zc = 0.044, cw = W * (sala ? 0.96 : 0.62); P.caixa(cw, 0.01, 0.062, 0, 0.005, zc, mad); P.caixa(cw, 0.014, 0.006, 0, 0.016, zc + 0.028, mad);   /* calha com rebordo */
    ['branco', 'amarelo', 'azul', 'rosa'].forEach((k, i) => giz(P, K, k, -cw * 0.3 + i * 0.1, 0.0146, zc - 0.008 + (i % 2) * 0.012, 0.05 + ((i * 7) % 4) * 0.01, (i - 1.5) * 0.06)); P.caixa(0.14, 0.022, 0.045, cw * 0.28, 0.021, zc - 0.002, K.madeira(0xb98a55)); P.caixa(0.138, 0.012, 0.043, cw * 0.28, 0.0165, zc - 0.002, K.tecido ? K.tecido(0x55524a) : K.plastico(0x55524a, 0.95));
  }
  function cavalete(P, c) {   /* dois montantes na frente, a pedra entre eles, e o pé de trás aberto, ligado por corrente */
    const { K, W, H, D } = c, mad = K.madeira(0x8a5c34), t = 0.035, zf = D / 2 - 0.02, hq = H * 0.68, y0 = H - hq - 0.03; [-1, 1].forEach((s) => P.caixa(t, H, 0.022, s * (W / 2 - t / 2), H / 2, zf, mad)); P.caixa(W - 2 * t, 0.04, 0.02, 0, H - 0.02, zf, mad); P.caixa(W - 2 * t, 0.04, 0.02, 0, y0 - 0.02, zf, mad); P.caixa(W - 2 * t, hq - 0.01, 0.01, 0, y0 + (hq - 0.01) / 2, zf + 0.002, pedra(c), { parte: 'superficie' });
    P.caixa(W * 0.7, 0.01, 0.05, 0, y0 - 0.038, zf + 0.033, mad); giz(P, K, 'branco', -0.08, y0 - 0.0285, zf + 0.035, 0.07); giz(P, K, 'amarelo', 0.03, y0 - 0.0285, zf + 0.037, 0.05, 0.1);
    const a = Math.atan2(D - 0.05, H - 0.06), L = (H - 0.05) / Math.cos(a); [-1, 1].forEach((s) => P.caixa(t * 0.9, L, 0.02, s * (W / 2 - t * 1.6), (H - 0.05) / 2, zf - 0.024 - (D - 0.05) / 2, mad, { rx: a })); P.caixa(W - 3.4 * t, 0.035, 0.018, 0, H * 0.3, zf - 0.024 - (D - 0.05) * (1 - (H * 0.3) / (H - 0.05)), mad, { rx: a });
    [-1, 1].forEach((s) => P.tubo([[s * (W / 2 - t * 1.6), H * 0.35, zf - 0.012], [s * (W / 2 - t * 1.6), H * 0.33, zf - D * 0.3], [s * (W / 2 - t * 1.6), H * 0.35, zf - 0.024 - (D - 0.05) * 0.63]], 0.002, K.metal(0x8d9196, 0.5)));
  }
  function lousa(P, c) { const { K, W, H } = c, mad = K.madeira(0xa77a48), m = 0.018; P.caixa(W - m * 1.4, H - m * 1.4, 0.005, 0, H / 2, 0, pedra(c), { parte: 'superficie' }); [[H - m / 2], [m / 2]].forEach(([y]) => P.caixa(W, m, 0.012, 0, y, 0, mad)); [-1, 1].forEach((s) => P.caixa(m, H - 2 * m, 0.012, s * (W / 2 - m / 2), H / 2, 0, mad)); }
  QE.SUP['quadro-negro376'] = (o, W, H, D, mo) => { if (mo === 'cavalete') { const t = 0.035, hq = H * 0.68, y0 = H - hq - 0.03; return { x0: -W / 2 + t, x1: W / 2 - t, y0, y1: y0 + hq - 0.01, z: D / 2 - 0.02 + 0.0078 }; } const m = mo === 'lousa' ? 0.018 : mo === 'verde300' ? 0.03 : 0.045; return { x0: -W / 2 + m, x1: W / 2 - m, y0: m, y1: H - m, z: mo === 'lousa' ? 0.0032 : 0.0067 }; };
  OD.registrar('quadro-negro376', { rotulo: 'Quadro negro (escreve com giz colorido)', padrao: 'negro120', icone: '🖍️', modelos: {
    negro120: { rotulo: 'Quadro negro 120 × 90 cm, ardósia com moldura de madeira', info: 'Calha com giz e apagador', w: 1.2, d: 0.13, h: 0.9, y0: 0.9, build: (P, c) => parede(P, c, false) },
    verde300: { rotulo: 'Quadro verde de sala de aula 300 × 120 cm', w: 3, d: 0.13, h: 1.2, y0: 0.85, build: (P, c) => parede(P, c, true) },
    cavalete: { rotulo: 'Quadro negro de cavalete 60 × 110 cm (calçada, cardápio)', w: 0.6, d: 0.5, h: 1.1, build: cavalete },
    lousa: { rotulo: 'Lousa de mão 30 × 21 cm', info: 'A pedra individual dos alunos do século XIX', w: 0.3, d: 0.014, h: 0.21, y0: 1.2, build: lousa } },
    painelExtra: (o) => '<div class="map-panel-section"><label class="map-panel-field"><span>Cor do quadro</span><select data-qn376>' + Object.keys(FUNDO).map((k) => '<option value="' + k + '"' + (fundoDe(o) === k ? ' selected' : '') + '>' + FUNDO[k][0] + '</option>').join('') + '</select></label></div>',
    wireExtra: (p, o, ctx, salvar) => { const s = p.querySelector('[data-qn376]'); if (s) s.addEventListener('change', () => { o.fundo376 = s.value; salvar({ fundo376: s.value }); }); } });
  OD.registrar('giz-quadro376', { rotulo: 'Giz para quadro negro', padrao: 'branco', icone: '🖍️', mao: true, nomeMao: 'o giz', modelos: Object.assign({}, Object.fromEntries(ORDEM.map((k) => [k, { rotulo: 'Giz ' + CORES[k][0], info: 'Na mão: segure o botão esquerdo mirando o quadro negro para escrever; R troca a cor.', w: 0.08, d: 0.009, h: 0.009, build: (P, c) => giz(P, c.K, k, 0, 0.0045, 0) }])),
    { caixa: { rotulo: 'Caixa de giz com oito cores', w: 0.1, d: 0.055, h: 0.03, build: (P, c) => { const pap = c.K.plastico(0xc9b48a, 0.9), { W, D } = c; P.caixa(W, 0.0015, D, 0, 0.00075, 0, pap); [-1, 1].forEach((s) => { P.caixa(W, 0.021, 0.0015, 0, 0.0105, s * (D / 2 - 0.00075), pap); P.caixa(0.0015, 0.021, D - 0.003, s * (W / 2 - 0.00075), 0.0105, 0, pap); }); ORDEM.forEach((k, i) => giz(P, c.K, k, 0, 0.0062 + (i > 3 ? 0.0095 : 0), -0.018 + (i % 4) * 0.012, 0.085)); } } }) });
  if (window.ObjCategorias && ObjCategorias.definir) { ObjCategorias.definir('giz-quadro376', 'papelaria'); ObjCategorias.definir('quadro-negro376', 'escritorio'); }
  (function ganchoR() { const M = window.MaoItens; if (!M || !M.registrarTeclaR) { setTimeout(ganchoR, 600); return; } M.registrarTeclaR('giz-quadro376', (d) => { const n = ORDEM[(ORDEM.indexOf(d.modelo || 'branco') + 1) % ORDEM.length]; try { Utils.toast('Giz ' + CORES[n][0], { duration: 1800 }); } catch (e) { /* ignora */ } return Object.assign({}, d, { modelo: n }); }); })();
  window.QuadroNegro376 = { CORES, FUNDO, corDe };
})();
