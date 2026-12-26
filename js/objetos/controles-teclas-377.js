/* ============================================================================================================================================
 * js/objetos/controles-teclas-377.js — [377ª rodada, lote 4] TECLAS E SÍMBOLOS DOS CONTROLES REMOTOS (window.Teclas377)
 *
 * Pedido (verbatim): "Sobre os objetos 'controle remoto', todos devem ser funcionais e ter os símbolos nas teclas e na carcaça do controle."
 *
 * CAUSA: no 3D as teclas eram caixinhas lisas, sem símbolo e sem ação (o teclado de verdade só existia numa janela, desenhada à parte, com
 *        outra disposição); o controle de 4 botões só tinha 2 funcionando; na TV moderna só ⏻ e "próximo canal" respondiam; o interruptor
 *        remoto (painel touch, botão e controle de parede) não comandava nada.
 *
 * Agora cada controle tem UMA planta (medidas em mm: carcaça, teclas, símbolos, ação) usada nos dois lugares: a peça 3D (carcaça e teclas
 * em relevo, com os símbolos pintados na mesma imagem) e a janela do teclado. No 3D: E com a mira numa tecla aperta aquela tecla (ela desce, o
 * indicador pisca e o aparelho obedece); E na carcaça abre o teclado grande; com o controle na mão, R = tecla principal e Shift+R = teclado.
 * Controles: TV (2), portão (2 e 4 botões), projetor, ar-condicionado (novo objeto) e interruptor remoto (touch, botão e controle de parede).
 * O pareamento por código (portão, TV) continua em controles-remotos-374.js; as teclas do projetor, em projetor-controle-350.js.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Teclas377) return;
  const V3 = () => window.View3D, TAU = Math.PI * 2;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mapas = () => { const L = []; [V3() && V3()._map, window.MapView && MapView._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };
  const mapa = () => mapas()[0] || null;
  const porId = (id) => { for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; };

  /* ═════════════ símbolos (desenho vetorial, em mm) ═════════════ */
  function sim(g, nome, x, y, t, cor) {
    g.save(); g.translate(x, y); g.scale(t, t); g.strokeStyle = g.fillStyle = cor || '#f3f4f6'; g.lineWidth = 0.11; g.lineCap = 'round'; g.lineJoin = 'round';
    const L = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1])); g.stroke(); }, F = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1])); g.closePath(); g.fill(); };
    const A = (cx, cy, r, a, b) => { g.beginPath(); g.arc(cx, cy, r, a, b); g.stroke(); }, D = (cx, cy, r) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }, txt = (s, px, dy) => { g.font = 'bold ' + px + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, dy || 0.04); };
    const falante = () => F(-0.46, -0.13, -0.26, -0.13, -0.04, -0.34, -0.04, 0.34, -0.26, 0.13, -0.46, 0.13);
    const bulbo = () => { g.beginPath(); g.arc(0, -0.1, 0.25, Math.PI * 0.76, Math.PI * 2.24); g.lineTo(0.11, 0.24); g.lineTo(-0.11, 0.24); g.closePath(); g.stroke(); L(-0.1, 0.34, 0.1, 0.34); L(-0.05, 0.44, 0.05, 0.44); };
    const raios = () => { for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); L(c * 0.36, s * 0.36 - 0.1, c * 0.47, s * 0.47 - 0.1); } };
    const trap = () => { g.beginPath(); g.moveTo(-0.24, -0.28); g.lineTo(0.24, -0.28); g.lineTo(0.46, 0.3); g.lineTo(-0.46, 0.3); g.closePath(); g.stroke(); };
    switch (nome) {
      case 'power': A(0, 0.03, 0.36, -Math.PI / 2 + 0.62, Math.PI * 1.5 - 0.62); L(0, -0.46, 0, -0.02); break;
      case 'mudo': falante(); L(0.12, -0.17, 0.44, 0.17); L(0.44, -0.17, 0.12, 0.17); break;
      case 'som': falante(); A(-0.02, 0, 0.2, -0.75, 0.75); A(-0.02, 0, 0.38, -0.75, 0.75); break;
      case 'mais': L(-0.32, 0, 0.32, 0); L(0, -0.32, 0, 0.32); break;
      case 'menos': L(-0.32, 0, 0.32, 0); break;
      case 'cima': F(0, -0.3, 0.36, 0.25, -0.36, 0.25); break;
      case 'baixo': F(0, 0.3, 0.36, -0.25, -0.36, -0.25); break;
      case 'esq': F(-0.3, 0, 0.25, -0.36, 0.25, 0.36); break;
      case 'dir': F(0.3, 0, -0.25, -0.36, -0.25, 0.36); break;
      case 'menu': [-0.24, 0, 0.24].forEach((v) => L(-0.32, v, 0.32, v)); break;
      case 'voltar': g.beginPath(); g.arc(0.06, 0.08, 0.27, -Math.PI / 2, Math.PI * 0.5); g.lineTo(-0.2, 0.35); g.stroke(); L(0.06, -0.19, -0.36, -0.19); F(-0.46, -0.19, -0.2, -0.38, -0.2, 0); break;
      case 'fonte': g.beginPath(); g.moveTo(-0.1, -0.34); g.lineTo(0.44, -0.34); g.lineTo(0.44, 0.34); g.lineTo(-0.1, 0.34); g.stroke(); L(-0.46, 0, 0.1, 0); F(0.24, 0, 0.02, -0.17, 0.02, 0.17); break;
      case 'av': g.strokeRect(-0.42, -0.3, 0.84, 0.54); L(-0.16, 0.38, 0.16, 0.38); L(-0.44, 0.36, 0.44, -0.42); break;
      case 'neve': for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a); L(-c * 0.44, -s * 0.44, c * 0.44, s * 0.44); [-1, 1].forEach((q) => { const px = c * 0.26 * q, py = s * 0.26 * q; [0.8, -0.8].forEach((b) => { const e = a + (q < 0 ? Math.PI : 0) + b; L(px, py, px + Math.cos(e) * 0.15, py + Math.sin(e) * 0.15); }); }); } break;
      case 'trapmais': trap(); L(-0.14, 0.03, 0.14, 0.03); L(0, -0.11, 0, 0.17); break;
      case 'trapmenos': trap(); L(-0.14, 0.03, 0.14, 0.03); break;
      case 'info': A(0, 0, 0.4, 0, TAU); D(0, -0.19, 0.06); L(0, -0.02, 0, 0.21); break;
      case 'lua': g.beginPath(); g.arc(0, 0, 0.38, 0.25, Math.PI * 1.55); g.arc(0.2, -0.13, 0.31, Math.PI * 1.36, 0.62, true); g.closePath(); g.fill(); break;
      case 'ult': A(0, 0, 0.3, -0.35, Math.PI * 0.72); A(0, 0, 0.3, Math.PI - 0.35, Math.PI * 1.72); F(0.42, -0.22, 0.14, -0.14, 0.36, 0.06); F(-0.42, 0.22, -0.14, 0.14, -0.36, -0.06); break;
      case 'portao': L(-0.46, -0.36, -0.46, 0.2); L(0.46, -0.36, 0.46, 0.2); [-0.24, 0.1].forEach((v) => L(-0.46, v, 0.46, v)); [-0.23, 0, 0.23].forEach((v) => L(v, -0.24, v, 0.1)); L(-0.24, 0.36, 0.24, 0.36); F(0.38, 0.36, 0.2, 0.26, 0.2, 0.46); F(-0.38, 0.36, -0.2, 0.26, -0.2, 0.46); break;
      case 'lampada': bulbo(); break;
      case 'tudo': bulbo(); raios(); break;
      case 'nada': bulbo(); L(-0.4, 0.36, 0.4, -0.44); break;
      case 'sino': g.beginPath(); g.moveTo(-0.36, 0.22); g.quadraticCurveTo(-0.24, 0.1, -0.24, -0.1); g.arc(0, -0.12, 0.24, Math.PI, 0); g.quadraticCurveTo(0.24, 0.1, 0.36, 0.22); g.closePath(); g.stroke(); D(0, 0.36, 0.07); L(0, -0.44, 0, -0.38); break;
      case 'ondas': D(0, 0, 0.08); [0.22, 0.4].forEach((r) => { A(0, 0, r, -0.75, 0.75); A(0, 0, r, Math.PI - 0.75, Math.PI + 0.75); }); break;
      case 'ir': D(0, 0.32, 0.08); [0.26, 0.46, 0.66].forEach((r) => A(0, 0.32, r, -Math.PI / 2 - 0.7, -Math.PI / 2 + 0.7)); break;
      case 'pilha': g.strokeRect(-0.42, -0.2, 0.76, 0.4); g.fillRect(0.38, -0.09, 0.08, 0.18); L(-0.28, 0, -0.12, 0); L(0.06, 0, 0.22, 0); L(0.14, -0.08, 0.14, 0.08); break;
      case 'estrela': { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.18 : 0.42; p.push(Math.cos(a) * r, Math.sin(a) * r); } F(...p); break; }
      case 'sol': A(0, 0, 0.19, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(Math.cos(a) * 0.32, Math.sin(a) * 0.32, Math.cos(a) * 0.45, Math.sin(a) * 0.45); } break;
      case 'gota': g.beginPath(); g.moveTo(0, -0.44); g.bezierCurveTo(0.12, -0.2, 0.3, 0, 0.3, 0.16); g.arc(0, 0.16, 0.3, 0, Math.PI); g.bezierCurveTo(-0.3, 0, -0.12, -0.2, 0, -0.44); g.closePath(); g.fill(); break;
      case 'modo': sim2(g, 'neve', -0.24, -0.1, 0.56, cor); sim2(g, 'sol', 0.26, 0.14, 0.56, cor); break;
      case 'vento': for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); g.beginPath(); g.ellipse(0, -0.25, 0.13, 0.21, 0.35, 0, TAU); g.fill(); g.restore(); } D(0, 0, 0.09); break;
      case 'oscilar': [-0.55, 0, 0.55].forEach((a) => L(0, -0.4, Math.sin(a) * 0.62, -0.4 + Math.cos(a) * 0.62)); A(0, -0.4, 0.78, Math.PI / 2 - 0.55, Math.PI / 2 + 0.55); break;
      case 'aleta': L(-0.4, -0.3, 0.4, -0.3); L(-0.4, -0.3, -0.28, -0.05); L(0.4, -0.3, 0.28, -0.05); L(-0.28, -0.05, 0.28, -0.05); [-0.16, 0, 0.16].forEach((v) => L(v, 0.12, v * 1.5, 0.4)); break;
      default: txt(nome, nome.length > 2 ? 0.46 : nome.length > 1 ? 0.72 : 1, 0.05);
    }
    g.restore();
  }
  function sim2(g, n, x, y, t, cor) { sim(g, n, x, y, t, cor); }

  /* ═════════════ plantas dos controles (mm; x para a direita, y do topo para baixo) ═════════════ */
  const R = (id, x, y, w, h, s, dica, o) => Object.assign({ id, x, y, w, h, r: Math.min(w, h) * 0.28, s, dica, alt: 1.9 }, o || {}), C = (id, x, y, r, s, dica, o) => R(id, x, y, 2 * r, 2 * r, s, dica, Object.assign({ r }, o || {}));
  const Tx = (t, x, y, tam, cor) => ({ t, x, y, tam, cor }), Sy = (s, x, y, tam, cor) => ({ s, x, y, tam, cor });
  const CINZA = '#4a5059', AP = '#9aa3ae';
  function planTV(longo) {
    const W = 46, L = longo ? 200 : 150, y0 = longo ? 40 : 33, py = longo ? 12.5 : 10.4, kh = longo ? 8.6 : 7.4, t = [];
    t.push(C('power', -13, 18, 5, 'power', 'liga / desliga a TV', { cor: '#c0262d' }), C('mudo', 13, 18, 4.6, 'mudo', 'mudo'));
    for (let i = 0; i < 9; i++) t.push(R('n' + (i + 1), (i % 3 - 1) * 13, y0 + Math.floor(i / 3) * py, 11, kh, String(i + 1), 'canal ' + (i + 1), { tam: 5 }));
    t.push(R('ult', -13, y0 + 3 * py, 11, kh, 'ult', 'volta ao canal anterior', { tam: 5.4 }), R('n0', 0, y0 + 3 * py, 11, kh, '0', 'canal 0', { tam: 5 }), R('info', 13, y0 + 3 * py, 11, kh, 'info', 'mostra o canal na tela', { tam: 5.4 }));
    const v = y0 + 4 * py + (longo ? 5 : 3.5), d = longo ? 19 : 16.5, k = longo ? 11 : 9.5; t.push(R('vol+', -13, v, 12, k, 'mais', 'aumenta o volume', { tam: 6 }), R('vol-', -13, v + d, 12, k, 'menos', 'diminui o volume', { tam: 6 }), R('ch+', 13, v, 12, k, 'cima', 'próximo canal', { tam: 5 }), R('ch-', 13, v + d, 12, k, 'baixo', 'canal anterior', { tam: 5 }), C('dormir', 0, v + d / 2, 4.8, 'lua', 'desliga sozinha (15, 30 ou 60 min)', { tam: 5.4 }));
    const imp = [Sy('ir', 0, 7.2, 5, '#b45353'), Sy('som', -13, v + d / 2, 4.6, AP), Tx('CANAL', 13, v + d / 2, 2.7, AP)]; let yb = v + d + 13;
    if (longo) { imp.push(Tx('FAVORITOS', 0, yb - 2, 2.7, AP)); [0, 1, 2, 3].forEach((i) => t.push(R('f' + i, (i % 2 ? 1 : -1) * 9.5, yb + 6 + Math.floor(i / 2) * 12, 15, 8.6, 'estrela', 'canal favorito ' + (i + 1), { tam: 4.6, sx: -3, leg: String(i + 1), cor: ['#8c2f39', '#2f6b46', '#8a6a1d', '#2c4f8c'][i] }))); yb += 32; }
    imp.push(Tx('ÓRBITA', 0, yb, 4, '#d5dae1'), Tx('TV', 0, yb + 5.2, 2.8, AP)); const pe = Math.min(L - 7, yb + 13); if (pe - yb > 9) imp.push(Sy('pilha', -8, pe, 6, AP), Tx('2 × AAA', 5, pe, 2.8, AP));
    return { chave: longo ? 'tvl' : 'tvc', W, L, H: 18, r: 9, cor: longo ? '#1d2025' : '#25292f', tecla: CINZA, led: [0, longo ? 26 : 25], t, imp, cel: 'ir' };
  }
  function planPortao(n) {
    const duas = n === 2, t = [], imp = []; if (duas) ['a', 'b'].forEach((k, i) => { t.push(C(k, 0, 21 + i * 19, 7.6, 'portao', 'botão ' + k.toUpperCase() + ': abre / fecha o portão dele', { tam: 9.6, cor: '#8d949c', sc: '#15181b' })); imp.push(Tx(k.toUpperCase(), -12.6, 21 + i * 19, 4.4, '#e5e7eb')); });
    else ['a', 'b', 'c', 'd'].forEach((k, i) => { const x = i % 2 ? 8.2 : -8.2, y = 22 + Math.floor(i / 2) * 17.5; t.push(C(k, x, y, 5.9, 'portao', 'botão ' + k.toUpperCase() + ': abre / fecha o portão dele', { tam: 7.6, cor: ['#d9dde2', '#9ca3af', '#4d86d9', '#c94f4f'][i], sc: i < 2 ? '#15181b' : '#ffffff' })); imp.push(Tx(k.toUpperCase(), x, y - 8.2, 3.4, '#e5e7eb')); });
    imp.push(Sy('ondas', duas ? 9.5 : 11, 7, 6, AP), Tx('ÓRBITA', 0, duas ? 52 : 49.5, 3.4, '#d5dae1'), Tx('433,92 MHz', 0, duas ? 55.8 : 53.5, 2.5, AP));
    return { chave: 'pt' + n, W: 35, L: 60, H: 12, r: 8, cor: duas ? '#1f2226' : '#23272d', tecla: '#8d949c', led: [0, 7], t, imp };
  }
  function planProjetor() {
    const leg = (id, x, y, s, dica, l, tam) => R(id, x, y, 14, 8, s, dica, { tam: tam || 6, leg2: l });
    return { chave: 'pj', W: 48, L: 165, H: 18, r: 12, cor: '#2b2e33', tecla: '#555b64', led: [0, 19], cel: 'ir', t: [C('power', -12.5, 19, 5.6, 'power', 'liga / desliga (para desligar, 2 vezes)', { cor: '#c0262d' }), leg('fonte', 12.5, 19, 'fonte', 'troca a entrada (HDMI 1, HDMI 2, VGA)', 'FONTE'), leg('mudo', -12.5, 36, 'av', 'apaga a imagem sem desligar', 'A/V MUTE'), leg('congelar', 12.5, 36, 'neve', 'congela a imagem', 'CONGELAR'),
      C('ok', 0, 66, 7, 'OK', 'confirma (menu)', { cor: '#2f62d9', tam: 7 }), R('cima', 0, 53, 12, 8.6, 'cima', 'para cima (menu)', { tam: 4.8 }), R('baixo', 0, 79, 12, 8.6, 'baixo', 'para baixo (menu)', { tam: 4.8 }), R('esq', -14, 66, 8.6, 12, 'esq', 'esquerda (menu: diminui)', { tam: 4.8 }), R('dir', 14, 66, 8.6, 12, 'dir', 'direita (menu: aumenta)', { tam: 4.8 }),
      leg('menu', -12.5, 95, 'menu', 'abre o menu na imagem', 'MENU', 5.4), leg('voltar', 12.5, 95, 'voltar', 'fecha o menu', 'VOLTAR'), leg('vol-', -12.5, 113, 'menos', 'diminui o volume', '', 5.4), leg('vol+', 12.5, 113, 'mais', 'aumenta o volume', '', 5.4), leg('keystone-', -12.5, 127, 'trapmenos', 'corrige o trapézio (−)', '', 6.4), leg('keystone+', 12.5, 127, 'trapmais', 'corrige o trapézio (+)', '', 6.4)],
    imp: [Sy('ir', 0, 7, 5, '#b45353'), Sy('som', 0, 113, 5, AP), Tx('KEYSTONE', 0, 134.6, 2.4, AP), Tx('VISOR', 0, 144, 4.2, '#d5dae1'), Tx('RC-35', 0, 149, 2.8, AP), Sy('pilha', -8, 156, 6, AP), Tx('2 × AAA', 5, 156, 2.8, AP)] };
  }
  function planAr() {
    const k = (id, x, y, s, l, d, o) => R(id, x, y, 14, 10, s, d, Object.assign({ tam: 6.4, leg2: l, cor: '#ffffff', sc: '#334155' }, o || {}));
    return { chave: 'ar', W: 52, L: 150, H: 17, r: 11, cor: '#e9ecef', tecla: '#ffffff', led: [0, 8.5], cel: 'ir', lcd: { x: 0, y: 32, w: 40, h: 30 }, t: [C('power', 0, 62, 7, 'power', 'liga / desliga o ar-condicionado', { cor: '#d9304f' }), k('mais', 15.5, 62, 'cima', 'TEMP +', 'aumenta a temperatura', { tam: 5 }), k('menos', -15.5, 62, 'baixo', 'TEMP −', 'diminui a temperatura', { tam: 5 }), k('modo', -11, 84, 'modo', 'MODO', 'modo (resfriar, aquecer, ventilar, secar…)', { tam: 9 }), k('vent', 11, 84, 'vento', 'VENTO', 'velocidade do ventilador'), k('swing', -11, 103, 'oscilar', 'OSCILAR', 'liga / desliga a oscilação'), k('aleta', 11, 103, 'aleta', 'ALETA', 'posição da aleta')],
      imp: [Tx('BRISA', 0, 122, 4.6, '#475569'), Sy('neve', 0, 130, 5.4, '#7c93ad'), Sy('pilha', -8, 141, 6, '#94a3b8'), Tx('2 × AAA', 5, 141, 2.8, '#94a3b8')] };
  }
  function planParede(modelo, o) {
    const cam = (o && o.remoto377 && o.remoto377.funcao) === 'campainha';
    if (modelo === 'botao') return { chave: 'bt' + (cam ? 'c' : ''), emPe: true, W: 86, L: 86, H: 8, r: 8, cor: '#f1f1ef', tecla: '#e6e9ec', led: [0, 7], t: [C('t1', 0, 43, 27.5, cam ? 'sino' : 'tudo', cam ? 'toca a campainha' : 'cena: acende / apaga todas as lâmpadas dela', { tam: 25, sc: '#64748b', alt: 9 })], imp: [Sy('ondas', 34, 78, 6, '#94a3b8'), Tx(cam ? 'CAMPAINHA' : 'CENA', -27, 79, 4, '#94a3b8')] };
    if (modelo === 'controle') { const k = (id, x, y, s, d, ob) => C(id, x, y, 6.6, s, d, Object.assign({ tam: 8 }, ob || {})); return { chave: 'pc', emPe: true, W: 45, L: 136, H: 15, r: 9, cor: '#2b2d31', tecla: '#5a616b', led: [0, 11], t: [k('tudo', -10, 40, 'tudo', 'acende tudo', { cor: '#2f7d4f' }), k('nada', 10, 40, 'nada', 'apaga tudo', { cor: '#8c2f39' })].concat([0, 1, 2, 3].map((i) => k('t' + (i + 1), i % 2 ? 10 : -10, 66 + Math.floor(i / 2) * 22, String(i + 1), 'canal ' + (i + 1) + ': acende / apaga', { tam: 7 }))), imp: [Sy('ondas', 0, 22, 8, AP)].concat([0, 1, 2, 3].map((i) => Sy('lampada', i % 2 ? 10 : -10, 77 + Math.floor(i / 2) * 22, 5, AP)), [Tx('ÓRBITA', 0, 114, 4, '#d5dae1'), Tx('433,92 MHz', 0, 119.4, 2.7, AP), Sy('pilha', 0, 127.5, 6, AP)]) }; }
    return { chave: 'th', emPe: true, W: 75, L: 120, H: 24, r: 4, cor: '#101216', tecla: '#101216', vidro: true, leds: [[0, 17], [0, 60.5]], t: [1, 2].map((i) => C('t' + i, 0, i === 1 ? 38 : 82, 14, 'lampada', 'tecla ' + i + ': acende / apaga', { tam: 15, sc: '#9ec5ff', alt: 0, anel: '#4f8fe8' })), imp: [Tx('1', 24, 38, 5, '#5b6b80'), Tx('2', 24, 82, 5, '#5b6b80'), Sy('ondas', 0, 110, 6, '#5b6b80')] };
  }
  const PLAN = {}, guarda = (k, f) => PLAN[k] || (PLAN[k] = f());
  const modelo = (o) => (window.ObjDet && ObjDet.modeloDe && ObjDet.REG[o.tipo] ? ObjDet.modeloDe(o) : o.modelo);
  function plantaDe(o) {
    if (!o) return null; const m = modelo(o);
    if (o.tipo === 'controle-tv374') return m === 'longo' ? guarda('tvl', () => planTV(true)) : guarda('tvc', () => planTV(false));
    if (o.tipo === 'controle-portao') return guarda('pt2', () => planPortao(2)); if (o.tipo === 'portao-automatico369') return m === 'controle' ? guarda('pt4', () => planPortao(4)) : null;
    if (o.tipo === 'controle-projetor') return guarda('pj', planProjetor); if (o.tipo === 'controle-ar377') return guarda('ar', planAr);
    if (o.tipo === 'interruptor-remoto') return guarda('p' + m + ((o.remoto377 && o.remoto377.funcao) || ''), () => planParede(m, o)); return null;
  }

  /* ═════════════ imagem da frente (carcaça + teclas) ═════════════ */
  function ret(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const tom = (h, f) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))))); return 'rgb(' + c.join(',') + ')'; };
  function pintar(S, e, janela) {
    const cv = document.createElement('canvas'); cv.width = Math.round(S.W * e); cv.height = Math.round(S.L * e); const g = cv.getContext('2d'); g.scale(cv.width / S.W, cv.height / S.L);
    if (janela) { ret(g, 0, 0, S.W, S.L, S.r); g.clip(); const d = g.createLinearGradient(0, 0, S.W, S.L); d.addColorStop(0, tom(S.cor, 0.16)); d.addColorStop(0.6, S.cor); d.addColorStop(1, tom(S.cor, -0.18)); g.fillStyle = d; } else g.fillStyle = S.cor;
    g.fillRect(0, 0, S.W, S.L); g.translate(S.W / 2, 0);
    S.imp.forEach((i) => { if (i.s) sim(g, i.s, i.x, i.y, i.tam, i.cor); else { g.fillStyle = i.cor; g.font = 'bold ' + i.tam + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i.t, i.x, i.y); } });
    if (S.lcd) { const q = S.lcd; g.fillStyle = '#5b6b56'; ret(g, q.x - q.w / 2 - 1.2, q.y - q.h / 2 - 1.2, q.w + 2.4, q.h + 2.4, 2.4); g.fill(); g.fillStyle = '#a9c2a0'; ret(g, q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, 1.6); g.fill(); }
    S.t.forEach((k) => {
      const c = k.cor || S.tecla, x = k.x - k.w / 2, y = k.y - k.h / 2;
      if (!k.anel) { g.fillStyle = tom(S.cor, -0.45); ret(g, x - 0.5, y - 0.5, k.w + 1, k.h + 1, k.r + 0.5); g.fill(); if (janela) { const d = g.createLinearGradient(0, y, 0, y + k.h); d.addColorStop(0, tom(c, 0.18)); d.addColorStop(1, tom(c, -0.16)); g.fillStyle = d; } else g.fillStyle = c; ret(g, x, y, k.w, k.h, k.r); g.fill(); }
      else { g.strokeStyle = k.anel; g.lineWidth = 0.7; g.beginPath(); g.arc(k.x, k.y, k.w / 2, 0, TAU); g.stroke(); }
      sim(g, k.s, k.x + (k.sx || 0), k.y, k.tam || Math.min(k.w, k.h) * 0.62, k.sc || '#f8fafc'); if (k.leg) { g.fillStyle = '#f8fafc'; g.font = 'bold 4.6px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.leg, k.x + 3, k.y + 0.2); }
      if (k.leg2) { g.fillStyle = tom(S.cor, 0) === S.cor ? AP : (parseInt(S.cor.slice(1, 3), 16) > 150 ? '#64748b' : AP); g.font = 'bold 2.5px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.leg2, k.x, k.y + k.h / 2 + 2.8); }
    });
    return cv;
  }

  /* ═════════════ peça 3D: carcaça e teclas numa malha só (a tecla apertada desce) ═════════════ */
  const contorno = (w, h, r, n) => { r = Math.min(r, w / 2, h / 2); const p = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; p.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } }); return p; };
  const _geo = {};
  function geometria(T, S) {
    const kc = S.chave; if (_geo[kc]) return _geo[kc].clone(); const pos = [], uv = [], faixas = [];
    const uvDe = (u, v) => [(u + S.W / 2) / S.W, (v + S.L / 2) / S.L], vtx = S.emPe ? (u, v, n) => [u, v, n] : (u, v, n) => [-u, n, v];   /* deitado: o topo do controle aponta para +z e os símbolos se leem de quem está atrás dele */
    const tri = (a, b, c) => [a, b, c].forEach((q) => { const p = vtx(q[0] / 1000, q[1] / 1000, q[2] / 1000), t = uvDe(q[3], q[4]); pos.push(p[0], p[1], p[2]); uv.push(t[0], t[1]); });
    const solido = (cx, cy, aneis, fundo, corUV) => { for (let k = 1; k < aneis.length; k++) { const A = aneis[k - 1], B = aneis[k], n = A.p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = (Q, m) => [cx + Q.p[m][0], cy + Q.p[m][1], Q.n].concat(corUV(cx + Q.p[m][0], cy + Q.p[m][1])); tri(q(A, i), q(A, j), q(B, j)); tri(q(A, i), q(B, j), q(B, i)); } } const U = aneis[aneis.length - 1], c = [cx, cy, U.n, cx, cy]; for (let i = 0; i < U.p.length; i++) { const j = (i + 1) % U.p.length, a = U.p[i], b = U.p[j]; tri(c, [cx + a[0], cy + a[1], U.n, cx + a[0], cy + a[1]], [cx + b[0], cy + b[1], U.n, cx + b[0], cy + b[1]]); }
      if (fundo) { const F = aneis[0], f = corUV(cx + F.p[0][0], cy); for (let i = 0; i < F.p.length; i++) { const j = (i + 1) % F.p.length; tri([cx, cy, F.n, f[0], f[1]], [cx + F.p[j][0], cy + F.p[j][1], F.n, f[0], f[1]], [cx + F.p[i][0], cy + F.p[i][1], F.n, f[0], f[1]]); } } };
    const b = S.vidro ? 1 : 1.6, N = 7; solido(0, 0, [{ p: contorno(S.W - 2 * b, S.L - 2 * b, S.r - b, N), n: 0 }, { p: contorno(S.W, S.L, S.r, N), n: b }, { p: contorno(S.W, S.L, S.r, N), n: S.H - b }, { p: contorno(S.W - 1.2 * b, S.L - 1.2 * b, S.r - b * 0.6, N), n: S.H - b * 0.3 }, { p: contorno(S.W - 2.4 * b, S.L - 2.4 * b, S.r - b, N), n: S.H }], true, (u) => [u > 0 ? S.W / 2 - 0.5 : 0.5 - S.W / 2, S.L / 2 - 1.2]);
    S.t.forEach((k) => { if (!k.alt) { faixas.push(null); return; } const i0 = pos.length / 3, cy = S.L / 2 - k.y, n = k.r >= k.w / 2 - 0.01 ? 8 : 4, h = S.H + k.alt, e = Math.min(0.7, k.alt * 0.3), ins = (u, v) => [k.x + (u - k.x) * 0.95, cy + (v - cy) * 0.95]; solido(k.x, cy, [{ p: contorno(k.w, k.h, k.r, n), n: S.H - k.alt * 0.6 }, { p: contorno(k.w, k.h, k.r, n), n: h - e }, { p: contorno(k.w - 2 * e, k.h - 2 * e, k.r - e, n), n: h }], false, ins); faixas.push([i0, pos.length / 3]); });
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.computeVertexNormals(); G.userData = { faixas }; _geo[kc] = G; return G.clone();
  }
  const _mat = {};
  function material(T, S) {
    if (_mat[S.chave]) return _mat[S.chave]; const cv = pintar(S, S.W > 60 ? 7 : 10), tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ map: tx, roughness: S.vidro ? 0.12 : 0.55, metalness: 0 }); m.userData.manterTextura = true; return (_mat[S.chave] = m);   /* os símbolos continuam mesmo com as texturas desligadas (são informação, não acabamento) */
  }
  const VIVOS = new Set();
  /** monta o controle; `por(mesh)` recebe cada malha já na posição (origem = centro da face de trás/baixo da carcaça) */
  function montar(T, S, o, por, wf) {
    const G = geometria(T, S), m = new T.Mesh(G, wf || material(T, S)), E = { m, S, id: o && o.id, prensa: [], pos0: G.attributes.position.array.slice(), leds: [] }; m.userData.semAssar = true; m.userData.semLod372 = true; m.userData.tc377 = E; m.userData.parte = 'teclas377'; por(m);
    (S.leds || (S.led ? [S.led] : [])).forEach(([x, y]) => { const mt = wf || new T.MeshStandardMaterial({ color: 0x4a1512, roughness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0 }), l = new T.Mesh(new T.CylinderGeometry(0.0013, 0.0013, 0.0008, 12), mt), v = S.L / 2 - y; l.position.set(...(S.emPe ? [x / 1000, v / 1000, S.H / 1000 + 0.0003] : [-x / 1000, S.H / 1000 + 0.0003, v / 1000])); if (S.emPe) l.rotation.x = Math.PI / 2; l.userData.semAssar = true; l.userData.parte = 'led'; por(l); E.leds.push(l); });
    if (S.lcd && !wf) { const q = S.lcd; E.cv = document.createElement('canvas'); E.cv.width = 256; E.cv.height = 192; E.tx = new T.CanvasTexture(E.cv); if (T.SRGBColorSpace) E.tx.colorSpace = T.SRGBColorSpace; const mt = new T.MeshBasicMaterial({ map: E.tx }); mt.userData.manterTextura = true; const p = new T.Mesh(new T.PlaneGeometry(q.w / 1000, q.h / 1000), mt); p.rotation.set(-Math.PI / 2, 0, Math.PI); p.position.set(-q.x / 1000, S.H / 1000 + 0.0003, (S.L / 2 - q.y) / 1000); p.userData.semAssar = true; por(p); }
    E.o = o; VIVOS.add(E); try { indicadores(E); } catch (e) { /* ignora */ } return E;
  }
  /** para os modelos do catálogo (P = coletor de peças) */
  function noModelo(P, c, S, x, y, z) { return montar(c.T, S, c.obj, (m) => { m.position.x += x || 0; m.position.y += y || 0; m.position.z += z || 0; P.soltas.push(m); }, null); }
  const naCena = (E) => { let p = E.m; while (p.parent) p = p.parent; return p.isScene === true || !!p.parent; };
  const vivoDe = (o) => { let r = null; VIVOS.forEach((E) => { if (E.id === o.id && E.m.parent && (!r || naCena(E))) r = E; }); return r; };

  /* indicadores: o LED verde do painel touch mostra se as lâmpadas da tecla estão acesas; o visor do ar mostra o estado do aparelho pareado */
  function indicadores(E) {
    if (E.S.chave === 'th') { const o = (E.id && porId(E.id)) || E.o; E.leds.forEach((l, i) => { const L = alvosDe(o, i, false), on = L.some(estado), k = on ? 1 : 0; if (l.userData.on !== k) { l.userData.on = k; l.material.color.setHex(on ? 0x22c55e : 0x10331d); l.material.emissive.setHex(0x22c55e); l.material.emissiveIntensity = on ? 1.6 : 0; } }); }
    if (E.cv) { const o = (E.id && porId(E.id)) || E.o, a = arDe(o, false), AC = window.ArCond362, s = a && AC && AC.st ? AC.st(a) : null, k = s ? [s.ligado, s.temp, s.modo, s.vent, s.swing].join() : 'x'; if (k !== E.kLcd) { E.kLcd = k; pintarLcd(E.cv.getContext('2d'), s); E.tx.needsUpdate = true; } }
  }
  const MODOS = { frio: 'neve', quente: 'sol', ventilar: 'vento', seco: 'gota', auto: 'modo' }, NMODO = { frio: 'frio', quente: 'quente', ventilar: 'ventilar', seco: 'desumidificar', auto: 'automático' }, NVENT = { auto: 'automático', baixa: 'baixo', media: 'médio', alta: 'alto' };
  function pintarLcd(g, s) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#a9c2a0'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#1c2a19'; g.textBaseline = 'middle'; g.textAlign = 'center'; if (!s) { g.font = 'bold 34px Arial'; g.fillText('SEM AR', 128, 80); g.font = 'bold 22px Arial'; g.fillText('aperte para parear', 128, 122); return; }
    if (!s.ligado) { sim(g, 'power', 128, 96, 90, '#1c2a19'); return; } g.font = 'bold 104px Arial'; g.fillText(Math.round(s.temp) + '°', 104, 82); sim(g, MODOS[s.modo] || 'modo', 214, 52, 58, '#1c2a19'); sim(g, 'vento', 34, 160, 42, '#1c2a19'); const n = typeof s.vent === 'number' ? s.vent : ({ auto: 2, baixa: 1, media: 3, alta: 4 })[s.vent] || 2; for (let i = 0; i < 4; i++) { if (i < n) g.fillRect(66 + i * 20, 176 - i * 9 - 10, 12, 10 + i * 9); else g.strokeRect(66 + i * 20, 176 - i * 9 - 10, 12, 10 + i * 9); } if (s.swing) sim(g, 'oscilar', 214, 146, 52, '#1c2a19');
  }

  function visor(a) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; cv.style.cssText = 'width:100%;height:100%;display:block;border-radius:4px'; pintarLcd(cv.getContext('2d'), a && window.ArCond362 ? ArCond362.st(a) : null); return cv; }

  /* ═════════════ apertar ═════════════ */
  let ligado = false;
  function animar(E, id) {
    const i = E.S.t.findIndex((k) => k.id === id); E.prensa.push({ i, t: performance.now() }); if (ligado) return; const ET = window.EnvironmentTimeSystem; if (!ET || !ET.porQuadro) return; ligado = true; let tl = 0;
    ET.porQuadro.push(() => { const a = performance.now(); VIVOS.forEach((E2) => { if (E2.prensa.length) quadro(E2, a); }); if (a - tl > 700) { tl = a; VIVOS.forEach((E2) => { if (!E2.m.parent || !naCena(E2)) { if (E2.m.parent == null && E2.velho) VIVOS.delete(E2); E2.velho = true; return; } E2.velho = false; if (E2.cv || E2.S.chave === 'th') try { indicadores(E2); } catch (e) { /* ignora */ } }); } });
  }
  function quadro(E, a) {
    const P = E.m.geometry.attributes.position, F = E.m.geometry.userData.faixas || (_geo[E.S.chave] && _geo[E.S.chave].userData.faixas), eixo = E.S.emPe ? 2 : 1; let mudou = false;
    E.prensa = E.prensa.filter((q) => { const u = (a - q.t) / 190, k = E.S.t[q.i], f = F && F[q.i]; if (f) { const d = u >= 1 ? 0 : Math.sin(Math.PI * u) * Math.min(k.alt * 0.55, 1.4) / 1000; for (let i = f[0]; i < f[1]; i++) P.array[i * 3 + eixo] = E.pos0[i * 3 + eixo] - d; mudou = true; } if (E.S.chave !== 'th') E.leds.forEach((l) => { if (l.material.emissive) l.material.emissiveIntensity = u < 1 ? 2.2 : 0; }); return u < 1; });
    if (mudou) P.needsUpdate = true;
  }
  /** aperta a tecla `id` do controle `o` (objeto do mapa ou os dados do item na mão) → texto do que aconteceu */
  function apertar(o, id) {
    const E = vivoDe(o); if (E) animar(E, id); try { if (window.Acess376) Acess376.som(o.id || 'mao', { rotulo: 'tecla do controle', cat: 'mecanica', forca: 0.3 }); } catch (e) { /* ignora */ }
    const C374 = window.Controles374, PJ = window.ProjetorControle350; let r = '';
    if (o.tipo === 'controle-tv374') r = C374 ? C374.tv(o, id) : ''; else if (o.tipo === 'controle-portao' || o.tipo === 'portao-automatico369') r = C374 ? C374.portao(o, id) : ''; else if (o.tipo === 'controle-projetor') r = PJ && PJ.apertar ? PJ.apertar(o, id) : ''; else if (o.tipo === 'controle-ar377') r = ar(o, id); else if (o.tipo === 'interruptor-remoto') r = remoto(o, id);
    if (E) { E.kLcd = null; try { indicadores(E); } catch (e) { /* ignora */ } } return r || '';
  }
  const erro = (t) => /Fora do|Nenhum|Nada|não |trancado|sem pilha|desligad[ao] \(/i.test(t);

  /* ═════════════ ar-condicionado ═════════════ */
  const ehAr = (o) => { const A = window.ArCond362; return !!(o && A && A.tipoDe && o.tipo === 'ar-condicionado'); };
  function arDe(ctl, aprender) {
    const m = mapa(); if (!m || !ctl) return null; const id = ctl.ar377 && ctl.ar377.alvo; if (id) { const a = (m.objects || []).find((x) => x.id === id); if (a) return a; } const c = V3() && V3()._engine && V3()._camera, p = ctl.x != null ? { x: ctl.x, y: ctl.y } : { x: c ? c.x : 0, y: c ? c.z : 0 };
    const L = (m.objects || []).filter((x) => ehAr(x) && Math.hypot(x.x - p.x, x.y - p.y) < 10 && (ctl.piso == null || (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, ctl) : (x.piso || 0) === (ctl.piso || 0)))).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)), a = L[0] || null; if (a && aprender) guardar(ctl, { ar377: { alvo: a.id } }); return a;
  }
  function ar(ctl, id) {
    const a = arDe(ctl, true), A = window.ArCond362; if (!a || !A) return '❄️ Nenhum ar-condicionado a menos de 10 m para parear.'; const c = V3() && V3()._engine && V3()._camera; if (c && Math.hypot(c.x - a.x, c.z - a.y) > 10) return '📡 Fora do alcance do infravermelho: chegue a menos de 10 m do aparelho.';
    const s0 = A.st(a); if (!s0.ligado && id !== 'power') return '❄️ O ar-condicionado está desligado (⏻ liga).'; A.acao(a, id); const s = A.st(porId(a.id) || a); return id === 'power' ? (s.ligado ? '❄️ Ar-condicionado ligado, ' + s.temp + ' °C.' : '❄️ Ar-condicionado desligado.') : id === 'mais' || id === 'menos' ? '❄️ ' + s.temp + ' °C' : id === 'modo' ? '❄️ Modo ' + (NMODO[s.modo] || s.modo) : id === 'vent' ? '❄️ Ventilador: ' + (NVENT[s.vent] || s.vent) : id === 'swing' ? '❄️ Oscilação ' + (s.swing ? 'ligada' : 'desligada') : '❄️ Aleta ajustada';
  }

  /* ═════════════ interruptor remoto: lâmpadas e aparelhos ═════════════ */
  function guardar(o, patch) { if (o.id && window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); Object.assign(o, patch); mapas().forEach((m) => { const x = (m.objects || []).find((y) => y.id === o.id); if (x && x !== o) Object.assign(x, patch); }); }
  const ehLamp = (o) => o.tipo === 'luminaria' || o.tipo === 'luminaria-mesa';
  const APAR = ['interruptor', 'tomada', 'tomada-20a', 'ventilador', 'ar-condicionado', 'tv-crt', 'tv-receptor', 'radio-receptor', 'cortina', 'portao-automatico', 'portao-automatico369', 'projetor'];
  const comandavel = (o) => !!o && (ehLamp(o) || (APAR.indexOf(o.tipo) >= 0 && !(o.tipo === 'portao-automatico369' && o.modelo === 'controle')));
  /** acende/apaga pelos mesmos caminhos da tecla E de cada aparelho */
  function acaoLiga(o) { const I = window.Interacao; if (!I) return null; const m = { obj: o, dist: 1, parte: null, malha: null, movel: null, ponto: null }; for (const h of I.handlers) { let r = null; try { r = h.alvo(m, V3()); } catch (e) { r = null; } if (r && /^(ligar|desligar|acender|apagar|abrir|fechar)\b/i.test(r.rotulo)) return r; } return null; }
  function estado(o) {
    if (!o) return false; if (o.tipo === 'luminaria-mesa') return o.ligada !== false; if (o.tipo === 'luminaria') return o.ligado !== false; const El = window.Eletrica;
    if (El && o.tipo === 'interruptor') return El.eDe(o).ligado !== false; if (El && /^tomada/.test(o.tipo)) return !!El.eDe(o).aparelhoLigado; if (/receptor$/.test(o.tipo)) return !!(o.receptor && o.receptor.ligado); if (o.tipo === 'cortina') return (+o.cortinaAbertura || 0) > 50; if (/^portao/.test(o.tipo)) return !!(o.abertos && o.abertos.portao); if (o.tipo === 'ar-condicionado' && window.ArCond362) return !!ArCond362.st(o).ligado; return !!o.ligado;
  }
  function comandar(o, on) {
    if (estado(o) === on) return; const eng = V3() && V3()._engine, El = window.Eletrica, refaz = () => { try { if (eng) eng.rebuildObjectIncremental(porId(o.id) || o); } catch (e) { /* ignora */ } };
    if (o.tipo === 'luminaria-mesa') { guardar(o, { ligada: on }); try { if (window.LuminariaMesaLigada) LuminariaMesaLigada.aplicar(eng, porId(o.id) || o); } catch (e) { /* ignora */ } return; }
    if (o.tipo === 'luminaria') { guardar(o, { ligado: on }); refaz(); if (!on && eng && eng._dynamicLights) for (let i = eng._dynamicLights.length - 1; i >= 0; i--) { const l = eng._dynamicLights[i]; if (l.userData && l.userData.ownerObjId === o.id) { if (l.parent) l.parent.remove(l); eng._dynamicLights.splice(i, 1); } } try { const m = mapa(); if (El && m && m.eletrica && m.eletrica.ativo && El.atualizar) El.atualizar(m, { avisar: false }); const ET = window.EnvironmentTimeSystem; if (ET && ET.aplicar) ET.aplicar(); } catch (e) { /* ignora */ } return; }
    if (El && o.tipo === 'interruptor') { El.alternarInterruptor(o.id); return; } if (El && /^tomada/.test(o.tipo)) { El.alternarAparelho(o.id); return; } if (/receptor$/.test(o.tipo) && window.Receptores) { Receptores.alternar(o.id); return; } if (/^portao/.test(o.tipo)) { guardar(o, { abertos: Object.assign({}, o.abertos || {}, { portao: on }) }); return; }
    if (o.tipo === 'ar-condicionado' && window.ArCond362) { ArCond362.acao(o, 'power'); return; } if (o.tipo === 'projetor' && window.ProjetorControle350) { ProjetorControle350.tecla(o, 'power'); if (!on) ProjetorControle350.tecla(o, 'power'); return; } const a = acaoLiga(o); if (a) { a.executar(); return; } guardar(o, { ligado: on }); refaz();
  }
  /** lâmpadas do mesmo andar que o controle alcança, da mais perto para a mais longe; as que estão atrás de uma parede ficam de fora */
  function lampadasPerto(o) {
    const m = mapa(); if (!m || o.x == null) return []; const cruza = (ax, ay, bx, by, w) => { const x1 = w.x1, y1 = w.y1, x2 = w.x2, y2 = w.y2; if ([x1, y1, x2, y2].some((v) => typeof v !== 'number')) return false; const d = (bx - ax) * (y2 - y1) - (by - ay) * (x2 - x1); if (Math.abs(d) < 1e-9) return false; const t = ((x1 - ax) * (y2 - y1) - (y1 - ay) * (x2 - x1)) / d, u = ((x1 - ax) * (by - ay) - (y1 - ay) * (bx - ax)) / d; return t > 0.02 && t < 0.98 && u > 0 && u < 1; };
    const a = o.angulo || 0, px = o.x - Math.sin(a) * 0.25, py = o.y + Math.cos(a) * 0.25, W = (m.walls || []).filter((w) => (window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(w, o) : (w.piso || 0) === (o.piso || 0))), D = (l) => Math.hypot(l.x - o.x, l.y - o.y), L = (m.objects || []).filter((l) => ehLamp(l) && l.id !== o.id && (l.piso || 0) === (o.piso || 0) && D(l) < 15).sort((p, q) => D(p) - D(q)), S = L.filter((l) => !W.some((w) => cruza(px, py, l.x, l.y, w))); return S.length ? S : L.slice(0, 4);
  }
  function alvosDe(o, canal, aprender) {
    if (!o) return []; const c = ((o.remoto377 && o.remoto377.canais) || [])[canal], m = mapa(), L = (m && m.objects) || []; if (c && c.length) return c.map((id) => L.find((x) => x.id === id)).filter(Boolean); if (!aprender) return [];
    const usados = new Set([].concat(...((o.remoto377 && o.remoto377.canais) || []).filter(Boolean))), P = lampadasPerto(o), livres = P.filter((l) => !usados.has(l.id)), esc = modelo(o) === 'botao' ? P : livres.slice(0, 1); if (!esc.length) return [];
    const canais = ((o.remoto377 && o.remoto377.canais) || []).slice(); while (canais.length <= canal) canais.push([]); canais[canal] = esc.map((l) => l.id); guardar(o, { remoto377: Object.assign({}, o.remoto377 || {}, { canais }) }); return esc;
  }
  const nomeDe = (o) => o.nome || ({ luminaria: 'Luminária', 'luminaria-mesa': 'Luminária de mesa', interruptor: 'Interruptor', tomada: 'Tomada', 'tomada-20a': 'Tomada 20 A', ventilador: 'Ventilador', 'ar-condicionado': 'Ar-condicionado', 'tv-crt': 'TV de tubo', 'tv-receptor': 'Aparelho de TV', 'radio-receptor': 'Rádio', cortina: 'Cortina', projetor: 'Projetor' })[o.tipo] || (/^portao/.test(o.tipo) ? 'Portão automático' : o.tipo);
  function remoto(o, id) {
    if ((o.remoto377 || {}).funcao === 'campainha') return campainha();
    if (id === 'tudo' || id === 'nada') { const c = [].concat(...((o.remoto377 && o.remoto377.canais) || []).map((_, i) => alvosDe(o, i, false))), L = c.length ? c : lampadasPerto(o); if (!L.length) return '💡 Nenhuma lâmpada perto para comandar.'; const on = id === 'tudo'; L.forEach((x) => comandar(porId(x.id) || x, on)); return (on ? '💡 Tudo aceso (' : '🌑 Tudo apagado (') + L.length + ').'; }
    const k = +id.slice(1) - 1, L = alvosDe(o, k, true); if (!L.length) return '💡 Nenhuma lâmpada livre perto para a tecla ' + (k + 1) + ' (escolha em Propriedades → 📡 O que cada tecla comanda).'; const on = !L.some(estado); L.forEach((x) => comandar(porId(x.id) || x, on)); const lz = L.every(ehLamp); return (on ? '💡 ' : '🌑 ') + (L.length === 1 ? nomeDe(L[0]) : L.length + (lz ? ' lâmpadas' : ' aparelhos')) + (lz ? (on ? ' acesa' : ' apagada') : on ? ' ligado' : ' desligado') + (L.length > 1 ? 's' : '') + '.';
  }
  function campainha() { try { const A = window.AudioContext || window.webkitAudioContext, c = campainha.c || (campainha.c = new A()); [[880, 0, 0.55], [698, 0.45, 0.8]].forEach(([f, t, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.14, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + d); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + d); }); } catch (e) { /* ignora */ } return '🔔 Ding-dong!'; }

  /* ═════════════ janela do teclado ═════════════ */
  const CSS = `.tc377{position:relative;flex:none;filter:drop-shadow(0 14px 26px rgba(0,0,0,.55));user-select:none}
.tc377 .fr{position:absolute;inset:0;background-size:100% 100%}
.tc377 button{position:absolute;margin:0;padding:0;border:0;min-width:0;min-height:0;cursor:pointer;background-color:transparent;background-repeat:no-repeat;box-shadow:0 2px 0 rgba(0,0,0,.55);transition:filter .12s,transform .06s,box-shadow .06s}
.tc377 button.chato{box-shadow:none}.tc377 button:hover{filter:brightness(1.22)}.tc377 button:active,.tc377 button.ap{transform:translateY(2px);box-shadow:none;filter:brightness(.86)}
.tc377 button:focus-visible{outline:2px solid #60a5fa;outline-offset:2px}
.tc377 .ld{position:absolute;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:#4a1512;transition:background .08s}.tc377 .ld.on{background:#ff3b30;box-shadow:0 0 8px #ff3b30}
.tc377-j{position:fixed;right:24px;top:70px;z-index:12050;display:flex;gap:12px;align-items:flex-start;font:12px system-ui,sans-serif;color:#e5e7eb}
.tc377-j .lado{width:230px;background:var(--surface,#151a22);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;padding:10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}.tc377-j .msg{margin:8px 0;min-height:32px;color:#fde68a}`;
  /** HTML do controle (mesma planta e mesmos símbolos do 3D); as teclas são <button data-k="id"> */
  function corpoHtml(S, alt) {
    if (!document.getElementById('tc377-css')) { const s = document.createElement('style'); s.id = 'tc377-css'; s.textContent = CSS; document.head.appendChild(s); }
    const e = Math.min((alt || Math.min(620, window.innerHeight - 110)) / S.L, S.W < 40 ? 6 : S.W > 60 ? 3.6 : 4.2), W = S.W * e, L = S.L * e, dpr = Math.min(2, window.devicePixelRatio || 1), k0 = S.chave + '@' + e.toFixed(2) + '@' + dpr, url = corpoHtml.c[k0] || (corpoHtml.c[k0] = pintar(S, e * dpr, true).toDataURL());
    return '<div class="tc377" style="width:' + W.toFixed(1) + 'px;height:' + L.toFixed(1) + 'px"><div class="fr" style="background-image:url(' + url + ');border-radius:' + (S.r * e) + 'px"></div>' + (S.leds || [S.led]).map((l) => '<span class="ld" style="left:' + ((l[0] + S.W / 2) * e).toFixed(1) + 'px;top:' + (l[1] * e).toFixed(1) + 'px"></span>').join('')
      + S.t.map((k) => { const x = (k.x + S.W / 2 - k.w / 2) * e, y = (k.y - k.h / 2) * e; return '<button type="button" data-k="' + k.id + '"' + (k.anel ? ' class="chato"' : '') + ' title="' + esc(k.dica.charAt(0).toUpperCase() + k.dica.slice(1)) + '" aria-label="' + esc(k.dica) + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + (k.w * e).toFixed(1) + 'px;height:' + (k.h * e).toFixed(1) + 'px;border-radius:' + (k.r * e).toFixed(1) + 'px;background-image:url(' + url + ');background-size:' + W.toFixed(1) + 'px ' + L.toFixed(1) + 'px;background-position:-' + x.toFixed(1) + 'px -' + y.toFixed(1) + 'px"></button>'; }).join('') + (S.lcd ? '<div data-lcd377 style="position:absolute;left:' + ((S.lcd.x - S.lcd.w / 2 + S.W / 2) * e) + 'px;top:' + ((S.lcd.y - S.lcd.h / 2) * e) + 'px;width:' + S.lcd.w * e + 'px;height:' + S.lcd.h * e + 'px"></div>' : '') + '</div>';
  }
  corpoHtml.c = {};
  const pisca = (raiz) => { raiz.querySelectorAll('.tc377 .ld').forEach((l) => { l.classList.add('on'); setTimeout(() => l.classList.remove('on'), 150); }); };
  let jan = null; function fechar() { if (jan) { jan.remove(); jan = null; } }
  function abrir(o) {
    const S = plantaDe(o); if (!S) return null; if (o.tipo === 'controle-projetor' && window.ProjetorControle350) { ProjetorControle350.abrirControle(o); return null; } if ((o.tipo === 'controle-tv374' || /portao/.test(o.tipo)) && window.Controles374) return Controles374.abrir(o);
    fechar(); try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* ignora */ } const arM = o.tipo === 'controle-ar377'; jan = document.createElement('div'); jan.className = 'tc377-j'; jan.setAttribute('data-janela374', 'temporaria');
    const alvo = () => { const a = porId(o.id) || o; if (arM) { const x = arDe(a, false); return x ? 'Aparelho: ' + esc(nomeDe(x)) : 'Nenhum ar-condicionado a menos de 10 m.'; } if ((a.remoto377 || {}).funcao === 'campainha') return 'Função: campainha.'; return S.t.filter((k) => /^t\d/.test(k.id)).map((k, i) => { const L = alvosDe(a, i, false); return 'Tecla ' + (i + 1) + ': ' + (L.length ? L.map((x) => esc(nomeDe(x))).join(', ') : '— (o 1º uso escolhe a lâmpada mais perto)'); }).join('<br>'); };
    jan.innerHTML = corpoHtml(S) + '<div class="lado"><b>' + (arM ? '❄️ Controle do ar-condicionado' : '💡 Interruptor remoto') + '</b><div data-alvo style="opacity:.85;margin:6px 0">' + alvo() + '</div><div class="msg" data-msg></div><button type="button" class="btn sm" data-x style="background:#dc2626;color:#fff;width:100%">✕ Fechar</button></div>'; document.body.appendChild(jan);
    const lcd = () => { const q = jan && jan.querySelector('[data-lcd377]'); if (q) q.replaceChildren(visor(arDe(porId(o.id) || o, false))); }; lcd();
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((t) => jan.addEventListener(t, (ev) => ev.stopPropagation()));
    jan.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.hasAttribute('data-x')) { fechar(); return; } const k = b.dataset.k; if (!k) return; pisca(jan); jan.querySelector('[data-msg]').textContent = apertar(porId(o.id) || o, k); jan.querySelector('[data-alvo]').innerHTML = alvo(); lcd(); }); return jan;
  }

  /* ═════════════ mira: qual tecla está no centro da tela ═════════════ */
  function teclaMirada(m) {
    let n = m && m.malha; const o = m && m.obj; if (!o || !m.ponto || m.dist > 2.5) return null; const E = (n && n.userData && n.userData.tc377) || vivoDe(o); if (!E) return null; const p = E.m.worldToLocal(m.ponto.clone()), u = (E.S.emPe ? p.x : -p.x) * 1000, v = E.S.L / 2 - (E.S.emPe ? p.y : p.z) * 1000; let b = null, bd = 1.6;
    E.S.t.forEach((k) => { const dx = Math.max(0, Math.abs(u - k.x) - k.w / 2), dy = Math.max(0, Math.abs(v - k.y) - k.h / 2), d = Math.hypot(dx, dy); if (d < bd) { bd = d; b = k; } }); return b;
  }

  /* ═════════════ painéis e registro ═════════════ */
  function painelRemoto(o) {
    const S = plantaDe(o), m = mapa(), c = o.remoto377 || {}, L = ((m && m.objects) || []).filter((x) => comandavel(x) && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, o) : (x.piso || 0) === (o.piso || 0))).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)).slice(0, 40), nt = S.t.filter((k) => /^t\d/.test(k.id)).length;
    return '<div class="map-panel-section" id="rm377"><div class="map-panel-section-title">📡 O que cada tecla comanda</div>' + (modelo(o) === 'botao' ? '<label class="map-panel-field"><span>Função</span><select data-rm377="funcao"><option value="">Cena: acende / apaga as lâmpadas escolhidas</option><option value="campainha"' + (c.funcao === 'campainha' ? ' selected' : '') + '>Campainha</option></select></label>' : '')
      + (c.funcao === 'campainha' ? '' : Array.from({ length: nt }, (_, i) => { const s = (c.canais || [])[i] || []; return '<label class="map-panel-field" style="display:block"><span>Tecla ' + (i + 1) + '</span><select multiple size="' + Math.min(5, Math.max(2, L.length)) + '" data-rm377="' + i + '" style="width:100%" title="Ctrl + clique escolhe mais de um. Sem escolha, o 1º uso pega a lâmpada mais perto do mesmo cômodo.">' + L.map((x) => '<option value="' + esc(x.id) + '"' + (s.indexOf(x.id) >= 0 ? ' selected' : '') + '>' + esc(nomeDe(x)) + ' — ' + Math.hypot(x.x - o.x, x.y - o.y).toFixed(1) + ' m</option>').join('') + '</select></label>'; }).join(''))
      + '<button type="button" class="btn sm" data-rm377-usar>🎛️ Usar</button><div style="font-size:11px;opacity:.75;margin-top:4px">No 3D: E com a mira na tecla aperta a tecla; na moldura, abre o teclado.</div></div>';
  }
  function fioRemoto(pn, o) {
    pn.querySelectorAll('[data-rm377]').forEach((s) => s.addEventListener('change', () => { const c = Object.assign({}, o.remoto377 || {}), k = s.dataset.rm377; if (k === 'funcao') { c.funcao = s.value || undefined; } else { const L = (c.canais || []).slice(); while (L.length <= +k) L.push([]); L[+k] = Array.from(s.selectedOptions).map((q) => q.value); c.canais = L; } guardar(o, { remoto377: c }); try { const e = V3() && V3()._engine; if (e && k === 'funcao') e.rebuildObjectIncremental(porId(o.id) || o); } catch (e) { /* ignora */ } }));
    const u = pn.querySelector('[data-rm377-usar]'); if (u) u.addEventListener('click', () => abrir(o));
  }
  function painelAr(o) { const m = mapa(), L = ((m && m.objects) || []).filter(ehAr), a = o.ar377 && o.ar377.alvo; return '<div class="map-panel-section" id="ar377"><div class="map-panel-section-title">📡 Pareamento do controle</div><label class="map-panel-field"><span>Ar-condicionado</span><select data-ar377><option value="">(o 1º uso pareia com o mais perto)</option>' + L.map((x) => '<option value="' + esc(x.id) + '"' + (a === x.id ? ' selected' : '') + '>' + esc(nomeDe(x)) + '</option>').join('') + '</select></label><button type="button" class="btn sm" data-ar377-usar>🎛️ Usar o controle</button></div>'; }
  function fioAr(pn, o) { const s = pn.querySelector('[data-ar377]'); if (s) s.addEventListener('change', () => guardar(o, { ar377: { alvo: s.value || null } })); const u = pn.querySelector('[data-ar377-usar]'); if (u) u.addEventListener('click', () => abrir(o)); }

  (function instalar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet, I = window.Interacao; if (!CC || !CC.reg || !OD || !OD.REG || !I || !I.registrar || !OD.REG['interruptor-remoto']) { if (n < 300) setTimeout(() => instalar(n + 1), 300); return; }
    if (!OD.REG['controle-ar377']) CC.reg('controle-ar377', { rotulo: 'Controle remoto de ar-condicionado (visor, temperatura, modo, vento, aleta)', icone: '❄️', cat: 'eletronica', mao: true, nomeMao: 'o controle do ar-condicionado', painelExtra: painelAr, wireExtra: fioAr, modelos: { padrao: { rotulo: 'Controle remoto de ar-condicionado (15 × 5,2 cm, visor)', info: 'E na tecla aperta · E na carcaça abre o teclado · na mão, R liga/desliga', w: 0.052, d: 0.15, h: 0.019, build: (P, c) => { noModelo(P, c, guarda('ar', planAr)); } } } });
    const RR = OD.REG['interruptor-remoto']; if (!RR._t377) { RR._t377 = true; const p0 = RR.painelExtra, w0 = RR.wireExtra; RR.painelExtra = (o) => (p0 ? p0(o) || '' : '') + painelRemoto(o); RR.wireExtra = (pn, o, c, s) => { if (w0) w0(pn, o, c, s); fioRemoto(pn, o); }; }
    I.registrar({ id: 'tecla-controle377', prioridade: 32, alvo(m) { const o = m && m.obj; if (!o || !plantaDe(o)) return null; const k = teclaMirada(m); if (!k) return null; return { rotulo: 'apertar: ' + k.dica, unica377: true, executar: () => { const r = apertar(porId(o.id) || o, k.id); if (r) toast(r, erro(r) ? 'error' : 'ok'); } }; } });
    I.registrar({ id: 'teclado-controle377', prioridade: 28, alvo(m) { const o = m && m.obj; if (!o || (o.tipo !== 'controle-ar377' && o.tipo !== 'interruptor-remoto') || m.dist > 2.5) return null; return { rotulo: 'usar o controle (teclado grande)', executar: () => abrir(porId(o.id) || o) }; } });
    (function mao(k) { const M = window.MaoItens; if (!M || !M.registrarTeclaR) { if (k < 40) setTimeout(() => mao(k + 1), 500); return; } M.registrarTeclaR('controle-ar377', (d, h, ev) => { const o = Object.assign({ tipo: 'controle-ar377' }, d); if (ev && ev.shiftKey) { abrir(o); return null; } const r = apertar(o, 'power'); if (r) toast(r, erro(r) ? 'error' : 'ok'); return o.ar377 ? Object.assign({}, d, { ar377: o.ar377 }) : null; }); })(0);
  })(0);

  window.Teclas377 = { visor, plantaDe, corpoHtml, pisca, noModelo, montar, apertar, abrir, fechar, teclaMirada, estado, comandar, alvosDe, lampadasPerto, sim, pintar, VIVOS, _plan: { planTV, planPortao, planProjetor, planAr, planParede } };
})();
