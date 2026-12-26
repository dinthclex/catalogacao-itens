/* =====================================================================================================================
 * js/objetos/placas-tomadas-369.js — [369ª rodada, lote 6] PLACAS DE SINALIZAÇÃO CONFIGURÁVEIS + TOMADA DO CABO DAS MESAS 25/26
 * (window.Placas369, window.Plugue369)
 *
 * Pedidos (verbatim, trechos):
 *  • "Placa 'não fume' tem diâmetro maior de 19,7cm, o contorno vermelho tem largura de 1,8cm. A placa tem 2mm de espessura." · "A placa
 *    'indicador de andar' tem 19,9cm x 19,9cm x 2mm. Os contornos, de fora para dentro, tem 4,5mm, 5mm e 5mm." · "'extintor de incêndio'
 *    20cm x 20cm x 2mm" · "'indicador de saída para a direita' e '... para a esquerda' 23,9cm x 12,5cm x 2mm" · "folha de aviso 'extintor'
 *    20,8cm x 29,5cm x 0,25mm" · "'sala' 15,3cm x 30,6cm x 2mm. A parte verde tem altura 15,1cm. A linha branca [...] tem 3mm." · "'energia
 *    elétrica' [...] parte de baixo do triângulo de 29,9cm" · "'banheiro' 15,2cm x 30,6cm x 2mm [...]" — "Faça essas placas configuráveis
 *    e editáveis com alguma das ferramentas de escritório do app [...] Por exemplo, poder variar a placa do andar. [...] Pesquise por mais
 *    placas de sinalização e implemente no catálogo."
 *  • "Sobre a mesa 25 e a mesa 26 [...] Tendo a conexão na extremidade do cabo, deve ter um objeto tomada elétrica com o encaixe para essa
 *    tomada. Nas configurações, deve ser possível trocar o tipo de conexão, também, para os padrões mais novos."
 *
 * Placas (tipo 'placa369', categoria Estrutura): o desenho é gerado num canvas a partir das opções (texto, cores, fotoluminescente,
 * fixação) e vira a textura da face; o contorno do corpo segue a forma (redonda, triangular, retangular com cantos arredondados, folha).
 * "✏️ Editar no Escritório" abre o editor de conteúdo (Documento, Planilha, Desenho, Imagem) com o desenho atual; "↺ Desenho padrão"
 * volta ao desenho gerado. As medidas do objeto (Largura × Altura × Profundidade) valem para o corpo e para o desenho.
 *
 * Tomada do cabo (tipo 'tomada369', categoria Elétrica): pendente no eletroduto do teto com a caixinha de madeira (como na foto), de
 * sobrepor na parede ou de piso; padrões: antigo (2 chatos + terra redondo, o da foto), NBR 14136 10 A e 20 A, Schuko e industrial
 * IEC 60309. No simulador de PC é uma tomada como as do app. As mesas 25/26 ganham no painel "Plugue do cabo" (o mesmo padrão), o gancho
 * na perna com o cabo enrolado e o botão "➕ Colocar a tomada deste plugue" (cria a tomada certa ao lado e liga o cabo). Um plugue que
 * não encaixa na tomada é recusado na ligação do cabo.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Placas369) return;
  const TAU = Math.PI * 2;
  const num = (v, d, a, b) => { const n = +String(v == null ? '' : v).replace(',', '.'); return Number.isFinite(n) && v !== '' && v != null ? Math.max(a, Math.min(b, n)) : d; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const hashTxt = (s) => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };

  /* ═════════════════════════ PICTOGRAMAS (canvas) ═════════════════════════ */
  const VERDE = '#0c6b3f', VERMELHO = '#d7191f', AMARELO = '#ffd200', AZUL = '#1757a6', BRANCO = '#ffffff', PRETO = '#141414';
  function traco(g, cor, lw) { g.strokeStyle = cor; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; }
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  /** pessoa correndo (rota de fuga), virada para dir = 1 (→) ou −1 (←); s = altura */
  function correndo(g, cx, cy, s, cor, dir) {
    g.save(); g.translate(cx, cy); g.scale(dir || 1, 1); traco(g, cor, s * 0.13); g.fillStyle = cor;
    g.beginPath(); g.arc(s * 0.16, -s * 0.38, s * 0.095, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(s * 0.08, -s * 0.24); g.lineTo(-s * 0.04, s * 0.06); g.stroke();   /* tronco */
    g.beginPath(); g.moveTo(-s * 0.04, s * 0.06); g.lineTo(s * 0.16, s * 0.2); g.lineTo(s * 0.12, s * 0.42); g.stroke();   /* perna da frente */
    g.beginPath(); g.moveTo(-s * 0.04, s * 0.06); g.lineTo(-s * 0.14, s * 0.26); g.lineTo(-s * 0.34, s * 0.3); g.stroke();   /* perna de trás */
    g.beginPath(); g.moveTo(-s * 0.26, -s * 0.06); g.lineTo(-s * 0.08, -s * 0.2); g.lineTo(s * 0.1, -s * 0.2); g.lineTo(s * 0.26, -s * 0.06); g.stroke();   /* braços */
    g.restore();
  }
  function seta(g, cx, cy, comp, alt, cor, dir) {
    g.save(); g.translate(cx, cy); g.scale(dir || 1, 1); g.fillStyle = cor; const c = comp / 2, a = alt / 2, ph = comp * 0.38;
    g.beginPath(); g.moveTo(-c, -a * 0.36); g.lineTo(c - ph, -a * 0.36); g.lineTo(c - ph, -a); g.lineTo(c, 0); g.lineTo(c - ph, a); g.lineTo(c - ph, a * 0.36); g.lineTo(-c, a * 0.36); g.closePath(); g.fill(); g.restore();
  }
  function porta(g, x, y, w, h, cor, lw) { traco(g, cor, lw); g.strokeRect(x, y, w, h); }
  function extintor(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); g.fillStyle = cor; traco(g, cor, s * 0.05);
    rr(g, -s * 0.17, -s * 0.2, s * 0.34, s * 0.62, s * 0.12); g.fill();   /* cilindro */
    g.fillRect(-s * 0.05, -s * 0.3, s * 0.1, s * 0.11);   /* válvula */
    g.beginPath(); g.moveTo(-s * 0.05, -s * 0.3); g.lineTo(-s * 0.27, -s * 0.36); g.lineTo(-s * 0.3, -s * 0.31); g.closePath(); g.fill();   /* gatilho */
    g.beginPath(); g.moveTo(s * 0.05, -s * 0.33); g.lineTo(s * 0.12, -s * 0.36); g.stroke();
    g.beginPath(); g.moveTo(-s * 0.1, -s * 0.31); g.quadraticCurveTo(-s * 0.36, -s * 0.18, -s * 0.3, s * 0.12); g.stroke();   /* mangueira */
    g.beginPath(); g.moveTo(-s * 0.3, s * 0.1); g.lineTo(-s * 0.35, s * 0.2); g.lineTo(-s * 0.25, s * 0.2); g.closePath(); g.fill();   /* difusor */
    g.restore();
  }
  function raio(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); g.fillStyle = cor; g.beginPath();
    g.moveTo(s * 0.06, -s * 0.5); g.lineTo(-s * 0.16, s * 0.04); g.lineTo(s * 0.02, s * 0.04); g.lineTo(-s * 0.08, s * 0.5); g.lineTo(s * 0.2, -s * 0.08); g.lineTo(s * 0.02, -s * 0.08); g.lineTo(s * 0.14, -s * 0.5); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-s * 0.08, s * 0.5); g.lineTo(-s * 0.16, s * 0.3); g.lineTo(-s * 0.02, s * 0.36); g.closePath(); g.fill(); g.restore();
  }
  function cigarro(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); g.rotate(-0.12); g.fillStyle = cor; g.fillRect(-s * 0.36, -s * 0.05, s * 0.5, s * 0.1); g.fillStyle = '#7a7a7a'; g.fillRect(s * 0.14, -s * 0.05, s * 0.2, s * 0.1);
    traco(g, cor, s * 0.035); for (let k = 0; k < 3; k++) { g.beginPath(); const x0 = -s * 0.34 + k * s * 0.06; g.moveTo(x0, -s * 0.09); g.bezierCurveTo(x0 - s * 0.05, -s * 0.16, x0 + s * 0.05, -s * 0.2, x0, -s * 0.28); g.stroke(); }
    g.restore();
  }
  function pessoa(g, cx, cy, s, cor, tipo) {
    g.save(); g.translate(cx, cy); g.fillStyle = cor;
    g.beginPath(); g.arc(0, -s * 0.4, s * 0.085, 0, TAU); g.fill();
    if (tipo === 'fem') { g.beginPath(); g.moveTo(-s * 0.06, -s * 0.28); g.lineTo(s * 0.06, -s * 0.28); g.lineTo(s * 0.2, s * 0.12); g.lineTo(-s * 0.2, s * 0.12); g.closePath(); g.fill(); g.fillRect(-s * 0.085, s * 0.12, s * 0.06, s * 0.36); g.fillRect(s * 0.025, s * 0.12, s * 0.06, s * 0.36); rr(g, -s * 0.2, -s * 0.28, s * 0.05, s * 0.3, s * 0.025); g.fill(); rr(g, s * 0.15, -s * 0.28, s * 0.05, s * 0.3, s * 0.025); g.fill(); }
    else { rr(g, -s * 0.12, -s * 0.29, s * 0.24, s * 0.4, s * 0.04); g.fill(); g.fillRect(-s * 0.11, s * 0.08, s * 0.095, s * 0.4); g.fillRect(s * 0.015, s * 0.08, s * 0.095, s * 0.4); rr(g, -s * 0.2, -s * 0.28, s * 0.06, s * 0.32, s * 0.03); g.fill(); rr(g, s * 0.14, -s * 0.28, s * 0.06, s * 0.32, s * 0.03); g.fill(); }
    g.restore();
  }
  function cadeirante(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); g.fillStyle = cor; traco(g, cor, s * 0.08);
    g.beginPath(); g.arc(-s * 0.08, -s * 0.38, s * 0.08, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-s * 0.1, -s * 0.26); g.lineTo(-s * 0.12, s * 0.02); g.lineTo(s * 0.12, s * 0.02); g.lineTo(s * 0.22, s * 0.26); g.lineTo(s * 0.3, s * 0.24); g.stroke();
    g.beginPath(); g.moveTo(-s * 0.1, -s * 0.16); g.lineTo(s * 0.1, -s * 0.16); g.stroke();
    traco(g, cor, s * 0.06); g.beginPath(); g.arc(-s * 0.06, s * 0.18, s * 0.22, -0.4, Math.PI * 1.45); g.stroke();
    g.restore();
  }
  function sino(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); g.fillStyle = cor; g.beginPath(); g.moveTo(-s * 0.28, s * 0.18); g.quadraticCurveTo(-s * 0.22, -s * 0.34, 0, -s * 0.34); g.quadraticCurveTo(s * 0.22, -s * 0.34, s * 0.28, s * 0.18); g.closePath(); g.fill();
    g.fillRect(-s * 0.32, s * 0.16, s * 0.64, s * 0.07); g.beginPath(); g.arc(0, s * 0.3, s * 0.07, 0, TAU); g.fill();
    traco(g, cor, s * 0.04); [0.4, 0.5].forEach((r) => { g.beginPath(); g.arc(0, -s * 0.05, s * r, -0.6, 0.3); g.stroke(); g.beginPath(); g.arc(0, -s * 0.05, s * r, Math.PI - 0.3, Math.PI + 0.6); g.stroke(); });
    g.restore();
  }
  function mangueira(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); traco(g, cor, s * 0.05); for (let r = 0.1; r <= 0.36; r += 0.065) { g.beginPath(); g.arc(-s * 0.06, 0, s * r, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(-s * 0.06 + s * 0.36, 0); g.lineTo(s * 0.42, s * 0.3); g.stroke(); g.fillStyle = cor; g.fillRect(s * 0.36, s * 0.28, s * 0.12, s * 0.1);
    g.fillStyle = cor; g.beginPath(); g.arc(-s * 0.06, 0, s * 0.06, 0, TAU); g.fill(); g.restore();
  }
  function escada(g, cx, cy, s, cor, desce) {
    g.save(); g.translate(cx, cy); traco(g, cor, s * 0.06); g.beginPath(); g.moveTo(-s * 0.45, s * 0.4); for (let i = 0; i < 4; i++) { g.lineTo(-s * 0.45 + (i + 1) * s * 0.2, s * 0.4 - i * s * 0.2); g.lineTo(-s * 0.45 + (i + 1) * s * 0.2, s * 0.4 - (i + 1) * s * 0.2); } g.stroke();
    correndo(g, -s * 0.06, -s * 0.08, s * 0.6, cor, desce ? -1 : 1); g.restore();
  }
  function encontro(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); g.fillStyle = cor; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy]) => { g.save(); g.translate(dx * s * 0.34, dy * s * 0.34); g.rotate(Math.atan2(-dy, -dx)); seta(g, 0, 0, s * 0.26, s * 0.2, cor, 1); g.restore(); });
    [[-0.07, 0], [0.07, 0]].forEach(([x]) => { g.beginPath(); g.arc(x * s, -s * 0.08, s * 0.045, 0, TAU); g.fill(); g.fillRect(x * s - s * 0.04, -s * 0.03, s * 0.08, s * 0.15); }); g.restore();
  }
  function oculos(g, cx, cy, s, cor) {
    g.save(); g.translate(cx, cy); g.fillStyle = cor; g.beginPath(); g.ellipse(0, s * 0.02, s * 0.3, s * 0.38, 0, 0, TAU); g.fill();
    g.fillStyle = AZUL; rr(g, -s * 0.26, -s * 0.08, s * 0.22, s * 0.14, s * 0.05); g.fill(); rr(g, s * 0.04, -s * 0.08, s * 0.22, s * 0.14, s * 0.05); g.fill(); g.fillRect(-s * 0.04, -s * 0.05, s * 0.08, s * 0.04); g.restore();
  }
  function reciclagem(g, x, y, s, cor) { traco(g, cor, s * 0.12); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * TAU / 3; g.beginPath(); g.arc(x, y, s * 0.4, a + 0.25, a + 1.7); g.stroke(); } }
  function texto(g, t, x, y, px, cor, peso, alinh, fonte) { g.fillStyle = cor; g.font = (peso || 'bold') + ' ' + Math.max(4, Math.round(px)) + 'px ' + (fonte || 'Arial, Helvetica, sans-serif'); g.textAlign = alinh || 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); }
  function textoCaber(g, t, x, y, px, larg, cor, peso, alinh) { g.font = (peso || 'bold') + ' ' + Math.round(px) + 'px Arial, Helvetica, sans-serif'; const w = g.measureText(t).width; if (w > larg) px *= larg / w; texto(g, t, x, y, px, cor, peso, alinh); }
  function miudo(g, W, H, cor, u) { texto(g, '149/20 · NBR 13434', W * 0.5, u ? u * 1.02 + Math.max(6, H * 0.028) * 0.6 : H * 0.045, Math.max(6, H * 0.028), cor, 'normal'); }
  /** moldura das placas de segurança: margem de fora (cor do fundo), filete (cor do desenho), resto (fundo). e = [4,5; 5; 5] mm */
  function moldura(g, W, H, pxm, fundo, filete, mm, r) {
    const m = mm || [4.5, 5, 5], a = m[0] / 1000 * pxm, b = m[1] / 1000 * pxm; g.fillStyle = fundo; rr(g, 0, 0, W, H, r); g.fill();
    traco(g, filete, b); rr(g, a + b / 2, a + b / 2, W - 2 * a - b, H - 2 * a - b, Math.max(1, r - a)); g.stroke();
    return a + b + m[2] / 1000 * pxm;   /* recuo da área útil */
  }

  /* ═════════════════════════ CATÁLOGO DAS PLACAS ═════════════════════════
   * forma: 'quad' (retângulo com cantos arredondados), 'circ', 'tri' (triângulo equilátero, base = largura), 'folha' (papel colado) */
  const PL = {};
  const def = (k, d) => { PL[k] = d; };
  def('nao_fume', { rotulo: 'Proibido fumar — redonda Ø 19,7 cm, contorno vermelho de 1,8 cm, 2 mm', forma: 'circ', w: 0.197, h: 0.197, e: 0.002, y0: 1.55, cores: { fundo: BRANCO, desenho: VERMELHO },
    desenhar(g, W, H, c, pxm) { const R = W / 2, a = num(c.anel, 0.018, 0.002, 0.06) * pxm; g.fillStyle = c.desenho; g.beginPath(); g.arc(R, R, R, 0, TAU); g.fill(); g.fillStyle = c.fundo; g.beginPath(); g.arc(R, R, R - a, 0, TAU); g.fill(); cigarro(g, R, R * 1.05, W * 0.62, PRETO); g.save(); g.translate(R, R); g.rotate(Math.PI / 4); g.fillStyle = c.desenho; g.fillRect(-(R - a), -a * 0.42, 2 * (R - a), a * 0.84); g.restore(); texto(g, c.texto || '', R, H * 0.86, H * 0.035, PRETO, 'normal'); } });
  def('andar', { rotulo: 'Indicador de andar 19,9 × 19,9 cm, 2 mm (contornos 4,5 / 5 / 5 mm) — texto editável', forma: 'quad', w: 0.199, h: 0.199, e: 0.002, y0: 1.6, cores: { fundo: VERDE, desenho: BRANCO }, texto: '2º', campos: ['texto'],
    desenhar(g, W, H, c, pxm) { const u = moldura(g, W, H, pxm, c.fundo, c.desenho, [4.5, 5, 5], 0.006 * pxm); miudo(g, W, H, c.desenho, u); textoCaber(g, c.texto, W / 2, H / 2 + H * 0.02, H * 0.42, W - 2 * u, c.desenho); reciclagem(g, W - u * 1.35, H - u * 1.35, u * 0.4, c.desenho); } });
  def('extintor', { rotulo: 'Extintor de incêndio 20 × 20 cm, 2 mm (vermelha, fotoluminescente)', forma: 'quad', w: 0.2, h: 0.2, e: 0.002, y0: 1.8, cores: { fundo: VERMELHO, desenho: BRANCO },
    desenhar(g, W, H, c, pxm) { const u = moldura(g, W, H, pxm, c.fundo, c.desenho, [4.5, 5, 5], 0.006 * pxm); miudo(g, W, H, c.desenho, u); extintor(g, W / 2 + W * 0.04, H / 2 + H * 0.02, H - 2.4 * u, c.desenho); reciclagem(g, W - u * 1.35, H - u * 1.35, u * 0.4, c.desenho); } });
  const saidaLado = (dir) => ({ rotulo: 'Saída de emergência para a ' + (dir > 0 ? 'direita' : 'esquerda') + ' 23,9 × 12,5 cm, 2 mm', forma: 'quad', w: 0.239, h: 0.125, e: 0.002, y0: 2.0, cores: { fundo: VERDE, desenho: BRANCO },
    desenhar(g, W, H, c, pxm) { const u = moldura(g, W, H, pxm, c.fundo, c.desenho, [4.5, 5, 5], 0.006 * pxm); miudo(g, W, H, c.desenho, u); const hh = H - 2 * u, xp = dir > 0 ? u + hh * 0.55 : W - u - hh * 0.55, xs = dir > 0 ? W - u - (W - 2 * u) * 0.3 : u + (W - 2 * u) * 0.3;
      porta(g, xp - hh * 0.42, u + hh * 0.02, hh * 0.84, hh * 0.96, c.desenho, hh * 0.06); correndo(g, xp - dir * hh * 0.04, H / 2, hh * 0.78, c.desenho, dir); seta(g, xs, H / 2, (W - 2 * u) * 0.36, hh * 0.62, c.desenho, dir); reciclagem(g, W - u * 1.35, H - u * 1.35, u * 0.4, c.desenho); } });
  def('saida_dir', saidaLado(1)); def('saida_esq', saidaLado(-1));
  def('saida', { rotulo: 'SAÍDA (texto) 25 × 12,5 cm, 2 mm (medida estimada)', forma: 'quad', w: 0.25, h: 0.125, e: 0.002, y0: 2.1, cores: { fundo: VERDE, desenho: BRANCO }, texto: 'SAÍDA', campos: ['texto'],
    desenhar(g, W, H, c, pxm) { const u = moldura(g, W, H, pxm, c.fundo, c.desenho, [4.5, 5, 5], 0.006 * pxm); miudo(g, W, H, c.desenho, u); textoCaber(g, c.texto, W / 2, H / 2 + H * 0.03, H * 0.42, W - 2.4 * u, c.desenho); reciclagem(g, W - u * 1.35, H - u * 1.35, u * 0.4, c.desenho); } });
  def('folha_extintor', { rotulo: 'Folha impressa do extintor 20,8 × 29,5 cm, 0,25 mm (papel colado, marcações à caneta)', forma: 'folha', w: 0.208, h: 0.295, e: 0.00025, y0: 1.25, cores: { fundo: '#d8f23a', desenho: '#e6c600' }, texto: 'PÓ', texto2: 'Patr.: 18190', campos: ['texto', 'texto2', 'marcas'],
    desenhar(g, W, H, c) {
      g.fillStyle = c.fundo; g.fillRect(0, 0, W, H); const s = W / 208, cor = '#1a1a1a', caneta = '#1f3fa8', marc = String(c.marcas == null ? 'A,B,4kg' : c.marcas).toLowerCase();
      ['A', 'B', 'C'].forEach((l, i) => { const x = W * (0.14 + i * 0.13); traco(g, cor, 1.2 * s); g.strokeRect(x, H * 0.03, W * 0.1, W * 0.1); texto(g, l, x + W * 0.05, H * 0.03 + W * 0.05, W * 0.07, cor); if (marc.indexOf(l.toLowerCase()) >= 0) { traco(g, caneta, 2.2 * s); g.beginPath(); g.moveTo(x - 2 * s, H * 0.03); g.lineTo(x + W * 0.1 + 2 * s, H * 0.03 + W * 0.1); g.moveTo(x + W * 0.1 + 2 * s, H * 0.03); g.lineTo(x - 2 * s, H * 0.03 + W * 0.1); g.stroke(); } });
      texto(g, 'Instituto de Física', W * 0.72, H * 0.06, W * 0.04, cor, 'normal');
      traco(g, cor, 2.4 * s); g.save(); g.translate(W * 0.36, H * 0.52); g.strokeRect(-W * 0.12, -H * 0.24, W * 0.24, H * 0.5); g.beginPath(); g.moveTo(-W * 0.04, -H * 0.24); g.lineTo(-W * 0.04, -H * 0.3); g.lineTo(W * 0.06, -H * 0.3); g.lineTo(W * 0.06, -H * 0.24); g.moveTo(-W * 0.04, -H * 0.28); g.quadraticCurveTo(-W * 0.24, -H * 0.24, -W * 0.2, -H * 0.06); g.stroke(); g.restore();
      ['2kg', '4kg', '6kg', '12kg'].forEach((t, i) => { const y = H * (0.36 + i * 0.1); traco(g, cor, 1.2 * s); g.beginPath(); g.arc(W * 0.26, y, W * 0.022, 0, TAU); g.stroke(); texto(g, t, W * 0.41, y, W * 0.085, cor, 'normal'); if (marc.indexOf(t) >= 0) { traco(g, caneta, 2.2 * s); g.beginPath(); g.moveTo(W * 0.24, y - W * 0.02); g.lineTo(W * 0.28, y + W * 0.02); g.moveTo(W * 0.28, y - W * 0.02); g.lineTo(W * 0.24, y + W * 0.02); g.stroke(); } });
      String(c.texto || '').split('').slice(0, 4).forEach((ch, i) => texto(g, ch, W * 0.8, H * (0.42 + i * 0.13), W * 0.2, c.desenho));
      texto(g, String(c.texto2 || ''), W * 0.08, H * 0.92, W * 0.055, cor, 'normal', 'left'); traco(g, caneta, 1.6 * s); g.beginPath(); g.moveTo(W * 0.4, H * 0.93); g.bezierCurveTo(W * 0.48, H * 0.9, W * 0.55, H * 0.95, W * 0.62, H * 0.91); g.stroke();
    } });
  const salaOuBanheiro = (rot, w, cores, extra) => Object.assign({ rotulo: rot, forma: 'quad', w, h: 0.306, e: 0.002, y0: 1.4, cores, campos: ['texto', 'texto2', 'texto3', 'alturaTopo'],
    desenhar(g, W, H, c, pxm) {
      const hT = num(c.alturaTopo, 0.151, 0.02, 0.3) * pxm, fil = 0.003 * pxm; rr(g, 0, 0, W, H, 0.004 * pxm); g.save(); g.clip(); g.fillStyle = c.fundo; g.fillRect(0, 0, W, hT); g.fillStyle = BRANCO; g.fillRect(0, hT, W, fil); g.fillStyle = c.baixo || '#1b2a4a'; g.fillRect(0, hT + fil, W, H); g.restore();
      this.topo && this.topo(g, W, H, c, pxm, hT);
      const yB = hT + fil, hB = H - yB;
      if (c.texto2) String(c.texto2).split('\\n').concat([]).join('\n').split('\n').forEach((l, i, a) => textoCaber(g, l, W * 0.1, yB + hB * (this.yTexto2 || 0.5) + (i - (a.length - 1) / 2) * hB * 0.1, hB * 0.085, W * 0.82, BRANCO, 'bold', 'left'));
      if (c.texto) textoCaber(g, c.texto, W * 0.9, yB + hB * 0.36, hB * 0.22, W * 0.8, BRANCO, 'bold', 'right');
      if (c.texto3) { g.fillStyle = BRANCO; g.beginPath(); g.arc(W * 0.14, H - hB * 0.12, hB * 0.04, 0, TAU); g.fill(); textoCaber(g, c.texto3, W * 0.21, H - hB * 0.12, hB * 0.055, W * 0.7, BRANCO, 'bold', 'left'); }
    } }, extra || {});
  def('sala', salaOuBanheiro('Identificação de sala 15,3 × 30,6 cm, 2 mm (verde 15,1 cm, filete branco 3 mm, azul) — setor e número editáveis', 0.153, { fundo: '#8dc63f', baixo: '#1b2a4a', desenho: BRANCO },
    { texto: '207', texto2: '', texto3: 'Instituto de Física', setor: 'Setor de Eletrônica', campos: ['setor', 'texto', 'texto3', 'alturaTopo'], topo(g, W, H, c, pxm, hT) { if (c.setor) textoCaber(g, c.setor, W * 0.08, hT * 0.1, hT * 0.06, W * 0.84, BRANCO, 'normal', 'left'); } }));
  const banheiro = (tipo, nome) => salaOuBanheiro('Banheiro — ' + nome + ' 15,2 × 30,6 cm, 2 mm (parte de cima 15,1 cm, filete branco 3 mm)', 0.152, { fundo: '#e3ebc8', baixo: '#1b2a4a', desenho: '#f1b9bd' },
    { texto: '', texto2: 'SANITÁRIO\n' + nome.toUpperCase(), yTexto2: 0.68, texto3: '', campos: ['texto2', 'texto', 'texto3', 'alturaTopo'], topo(g, W, H, c, pxm, hT) { if (tipo === 'acess') cadeirante(g, W / 2, hT * 0.52, hT * 0.7, c.desenho); else if (tipo === 'uni') { pessoa(g, W * 0.33, hT * 0.52, hT * 0.72, c.desenho, 'masc'); pessoa(g, W * 0.67, hT * 0.52, hT * 0.72, c.desenho, 'fem'); } else pessoa(g, W / 2, hT * 0.52, hT * 0.78, c.desenho, tipo); } });
  def('banheiro_masc', banheiro('masc', 'Masculino')); def('banheiro_fem', banheiro('fem', 'Feminino')); def('banheiro_acess', banheiro('acess', 'Acessível')); def('banheiro_uni', banheiro('uni', 'Unissex'));
  def('energia', { rotulo: 'Risco de choque elétrico — triângulo com base de 29,9 cm, 2 mm', forma: 'tri', w: 0.299, h: 0.299 * Math.sqrt(3) / 2, e: 0.002, y0: 1.6, cores: { fundo: AMARELO, desenho: PRETO },
    desenhar(g, W, H, c, pxm) { const tri = (k) => { const m = k * pxm; g.beginPath(); g.moveTo(W / 2, m * 1.9); g.lineTo(W - m * 1.65, H - m); g.lineTo(m * 1.65, H - m); g.closePath(); }; g.lineJoin = 'round'; g.fillStyle = c.fundo; tri(0.002); g.fill(); g.fillStyle = c.desenho; tri(0.012); g.fill(); g.fillStyle = c.fundo; tri(0.024); g.fill(); if (!c.semRaio) raio(g, W / 2, H * 0.62, H * 0.5, c.desenho); texto(g, c.texto || '', W / 2, H * 0.93, H * 0.035, c.desenho, 'normal'); } });
  def('atencao', { rotulo: 'Atenção (triângulo com "!") base 25 cm — degrau, piso escorregadio, cuidado', forma: 'tri', w: 0.25, h: 0.25 * Math.sqrt(3) / 2, e: 0.002, y0: 1.6, cores: { fundo: AMARELO, desenho: PRETO }, texto: '!', campos: ['texto'],
    desenhar(g, W, H, c, pxm) { PL.energia.desenhar.call(this, g, W, H, Object.assign({}, c, { texto: '', semRaio: true }), pxm); textoCaber(g, c.texto || '!', W / 2, H * 0.64, H * 0.46, W * 0.4, c.desenho); } });
  const seguranca = (rot, w, h, cores, fn, extra) => Object.assign({ rotulo: rot, forma: 'quad', w, h, e: 0.002, y0: 1.8, cores, desenhar(g, W, H, c, pxm) { const u = moldura(g, W, H, pxm, c.fundo, c.desenho, [4.5, 5, 5], 0.006 * pxm); miudo(g, W, H, c.desenho, u); fn(g, W, H, c, u); } }, extra || {});
  def('hidrante', seguranca('Hidrante / mangotinho 20 × 20 cm (vermelha)', 0.2, 0.2, { fundo: VERMELHO, desenho: BRANCO }, (g, W, H, c, u) => mangueira(g, W / 2, H / 2, H - 2.6 * u, c.desenho)));
  def('alarme', seguranca('Alarme de incêndio (acionador manual) 20 × 20 cm', 0.2, 0.2, { fundo: VERMELHO, desenho: BRANCO }, (g, W, H, c, u) => sino(g, W / 2, H / 2, H - 2.6 * u, c.desenho)));
  def('escada_desce', seguranca('Escada de emergência (descendo) 23,9 × 12,5 cm', 0.239, 0.125, { fundo: VERDE, desenho: BRANCO }, (g, W, H, c, u) => { escada(g, W * 0.34, H / 2, H - 2.2 * u, c.desenho, true); seta(g, W * 0.75, H / 2, W * 0.28, H * 0.42, c.desenho, -1); }));
  def('ponto_encontro', seguranca('Ponto de encontro 30 × 30 cm', 0.3, 0.3, { fundo: VERDE, desenho: BRANCO }, (g, W, H, c, u) => { encontro(g, W / 2, H / 2 - H * 0.04, H - 3 * u, c.desenho); textoCaber(g, c.texto || 'PONTO DE ENCONTRO', W / 2, H - u * 1.3, u * 0.7, W - 2 * u, c.desenho); }, { texto: 'PONTO DE ENCONTRO', campos: ['texto'] }));
  def('porta_corta_fogo', seguranca('Porta corta-fogo: mantenha fechada 30 × 12,5 cm', 0.3, 0.125, { fundo: VERDE, desenho: BRANCO }, (g, W, H, c, u) => { const l = String(c.texto || '').split('\n'); l.forEach((t, i) => textoCaber(g, t, W / 2, H / 2 + (i - (l.length - 1) / 2) * H * 0.26, H * 0.2, W - 2.4 * u, c.desenho)); }, { texto: 'PORTA CORTA-FOGO\nMANTENHA FECHADA', campos: ['texto'] }));
  def('nao_elevador', { rotulo: 'Em caso de incêndio não use o elevador 20 × 30 cm', forma: 'quad', w: 0.2, h: 0.3, e: 0.002, y0: 1.5, cores: { fundo: BRANCO, desenho: VERMELHO }, texto: 'EM CASO DE INCÊNDIO\nNÃO USE O ELEVADOR', campos: ['texto'],
    desenhar(g, W, H, c, pxm) { g.fillStyle = c.fundo; rr(g, 0, 0, W, H, 0.006 * pxm); g.fill(); const R = W * 0.38, cx = W / 2, cy = H * 0.34; traco(g, c.desenho, W * 0.07); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke(); g.fillStyle = PRETO; g.fillRect(cx - R * 0.42, cy - R * 0.6, R * 0.84, R * 1.2); g.fillStyle = BRANCO; g.fillRect(cx - R * 0.36, cy - R * 0.52, R * 0.72, R * 1.04); pessoa(g, cx - R * 0.16, cy + R * 0.06, R * 0.8, PRETO, 'masc'); pessoa(g, cx + R * 0.16, cy + R * 0.06, R * 0.8, PRETO, 'fem'); g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.fillStyle = c.desenho; g.fillRect(-R, -W * 0.035, 2 * R, W * 0.07); g.restore();
      String(c.texto || '').split('\n').forEach((t, i, a) => textoCaber(g, t, W / 2, H * 0.78 + (i - (a.length - 1) / 2) * H * 0.08, H * 0.06, W * 0.9, PRETO)); } });
  def('uso_epi', { rotulo: 'Uso obrigatório de óculos de proteção — azul Ø 20 cm', forma: 'circ', w: 0.2, h: 0.2, e: 0.002, y0: 1.6, cores: { fundo: AZUL, desenho: BRANCO },
    desenhar(g, W, H, c) { g.fillStyle = c.fundo; g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, TAU); g.fill(); oculos(g, W / 2, H / 2, W * 0.72, c.desenho); } });
  def('acessibilidade', { rotulo: 'Símbolo internacional de acesso 20 × 20 cm (azul)', forma: 'quad', w: 0.2, h: 0.2, e: 0.002, y0: 1.6, cores: { fundo: AZUL, desenho: BRANCO },
    desenhar(g, W, H, c, pxm) { g.fillStyle = c.fundo; rr(g, 0, 0, W, H, 0.008 * pxm); g.fill(); cadeirante(g, W / 2, H / 2, H * 0.78, c.desenho); } });
  const ORDEM = Object.keys(PL);
  const ANDARES = [['andar_t', 'Térreo', 'T'], ['andar_1', '1º andar', '1º'], ['andar_2', '2º andar', '2º'], ['andar_3', '3º andar', '3º'], ['andar_ss', 'Subsolo', 'SS']];

  /* ═════════════════════════ CONFIGURAÇÃO E TEXTURA ═════════════════════════ */
  function baseDe(o) { const k = (o && o.modelo) || 'nao_fume'; const a = ANDARES.find((x) => x[0] === k); return a ? { pl: PL.andar, texto: a[2] } : { pl: PL[k] || PL.nao_fume, texto: null }; }
  function cfgPlaca(o) {
    const b = baseDe(o), p = b.pl, c = Object.assign({ texto: b.texto != null ? b.texto : (p.texto || ''), texto2: p.texto2 || '', texto3: p.texto3 || '', setor: p.setor || '', marcas: p.marcas, fundo: p.cores.fundo, desenho: p.cores.desenho, baixo: p.cores.baixo, foto: /^(nao_fume|extintor|saida|andar|hidrante|alarme|escada|ponto|porta_corta)/.test(o && o.modelo || '') || (b.texto != null), fixacao: 'fita' }, (o && o.placa369) || {});
    return { p, c };
  }
  const PXM_MAX = 1024;
  function canvasPlaca(o, W, H) {
    const { p, c } = cfgPlaca(o), pxm = Math.min(4200, PXM_MAX / Math.max(W, H)), cw = Math.max(8, Math.round(W * pxm)), ch = Math.max(8, Math.round(H * pxm));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
    if (p.forma === 'circ') { g.save(); g.beginPath(); g.ellipse(cw / 2, ch / 2, cw / 2, ch / 2, 0, 0, TAU); g.clip(); }
    try { p.desenhar.call(p, g, cw, ch, c, pxm); } catch (e) { console.warn('[placa369]', e); }
    if (p.forma === 'circ') g.restore();
    return cv;
  }
  const TEX = new Map();
  function texturaPlaca(T, o, W, H) {
    const img = o && o.conteudo369 && o.conteudo369.dataUrl;
    const chave = img ? 'img' + hashTxt(img) + '_' + W.toFixed(3) + 'x' + H.toFixed(3) : 'pl' + hashTxt(JSON.stringify([o.modelo, o.placa369 || {}, W.toFixed(3), H.toFixed(3)]));
    if (TEX.has(chave)) return TEX.get(chave);
    let tex;
    if (img) {
      const pxm = Math.min(4200, PXM_MAX / Math.max(W, H)), cv = document.createElement('canvas'); cv.width = Math.round(W * pxm); cv.height = Math.round(H * pxm);
      tex = new T.CanvasTexture(cv); const im = new Image(); im.onload = () => { try { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); tex.needsUpdate = true; } catch (e) { /* ignora */ } }; im.src = img;
    } else tex = new T.CanvasTexture(canvasPlaca(o, W, H));
    if ('colorSpace' in tex && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; else if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4; TEX.set(chave, tex); if (TEX.size > 120) { const k0 = TEX.keys().next().value; try { TEX.get(k0).dispose(); } catch (e) { /* ignora */ } TEX.delete(k0); }
    return tex;
  }
  function formaShape(T, forma, W, H, r) {
    const s = new T.Shape();
    if (forma === 'circ') { s.absellipse(0, 0, W / 2, H / 2, 0, TAU, false, 0); return s; }
    if (forma === 'tri') { const k = Math.min(r, W * 0.06); s.moveTo(-W / 2 + k, -H / 2); s.lineTo(W / 2 - k, -H / 2); s.quadraticCurveTo(W / 2, -H / 2, W / 2 - k * 0.5, -H / 2 + k * 0.87); s.lineTo(k * 0.5, H / 2 - k * 0.87); s.quadraticCurveTo(0, H / 2, -k * 0.5, H / 2 - k * 0.87); s.lineTo(-W / 2 + k * 0.5, -H / 2 + k * 0.87); s.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + k, -H / 2); return s; }
    const x = -W / 2, y = -H / 2; r = Math.min(r, W / 2, H / 2); s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r); s.lineTo(x + W, y + H - r); s.quadraticCurveTo(x + W, y + H, x + W - r, y + H); s.lineTo(x + r, y + H); s.quadraticCurveTo(x, y + H, x, y + H - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  function buildPlaca(P, ctx) {
    const { T, K, obj } = ctx, { p, c } = cfgPlaca(obj), W = Math.max(0.02, ctx.W || p.w), H = Math.max(0.02, ctx.H || p.h), e = Math.max(0.0002, Math.min(0.03, ctx.D || p.e));
    const r = p.forma === 'folha' ? 0.0005 : p.forma === 'tri' ? 0.012 : 0.006, sh = formaShape(T, p.forma, W, H, r);
    if (p.forma === 'folha') P.caixa(W, H, e, 0, H / 2, 0, K.papel(0xf4f4ee), { semArred: true });
    else { const geo = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 24 }); geo.translate(0, H / 2, -e / 2); P.add(geo, K.plastico(0xf1f1ee, 0.5), 0, 0, 0); }
    if (ctx.wf) return;
    const tex = texturaPlaca(T, obj, W, H), foto = !!c.foto && !(obj.conteudo369 && obj.conteudo369.dataUrl);
    const mat = new T.MeshStandardMaterial({ map: tex, roughness: p.forma === 'folha' ? 0.9 : 0.42, metalness: 0, transparent: false, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    if (foto) { mat.emissive = new T.Color(0x2c3a2c); mat.emissiveMap = tex; }
    const fg = new T.ShapeGeometry(sh, 24), pos = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);
    P.add(fg, mat, 0, H / 2, e / 2 + 0.0003, { solta: true });
    if (p.forma === 'folha') { const fita = K.plastico(0xf3efe0, 0.3); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => P.caixa(0.05, 0.016, 0.0002, sx * (W / 2 - 0.006), H / 2 + sy * (H / 2 - 0.004), e / 2 + 0.0006, fita, { semArred: true, rz: sx * sy * 0.7 })); }
    else if (c.fixacao === 'parafusos') { const mP = K.metal(0xd9dde2, 0.3), q = p.forma === 'circ' ? [[0, H / 2 - 0.012], [0, -H / 2 + 0.012]] : p.forma === 'tri' ? [[0, H / 2 - 0.05], [-W / 2 + 0.05, -H / 2 + 0.02], [W / 2 - 0.05, -H / 2 + 0.02]] : [[-W / 2 + 0.01, H / 2 - 0.01], [W / 2 - 0.01, H / 2 - 0.01], [-W / 2 + 0.01, -H / 2 + 0.01], [W / 2 - 0.01, -H / 2 + 0.01]]; q.forEach(([x, y]) => P.cil(0.0035, 0.0035, 0.0015, x, H / 2 + y, e / 2 + 0.0008, mP, { seg: 10, rx: Math.PI / 2 })); }
  }

  /* ═════════════════════════ PAINEL DAS PLACAS (+ Escritório) ═════════════════════════ */
  const ROT_CAMPO = { texto: 'Texto principal', texto2: 'Texto 2 (Enter = \\n)', texto3: 'Rodapé', setor: 'Setor (em cima)', alturaTopo: 'Altura da parte de cima (m)', marcas: 'Marcações à caneta (ex.: A,B,4kg)' };
  function painelPlaca(o) {
    const { p, c } = cfgPlaca(o), img = !!(o.conteudo369 && o.conteudo369.dataUrl), campos = p.campos || [];
    const inp = (k, v, tp) => '<label class="map-panel-field"><span>' + esc(ROT_CAMPO[k] || k) + '</span><input type="' + (tp || 'text') + '" data-pl369="' + k + '" value="' + esc(String(v == null ? '' : v).replace(/\n/g, '\\n')) + '"></label>';
    return '<div class="map-panel-section" id="pl369"><div class="map-panel-section-title">🪧 Placa de sinalização</div>'
      + campos.map((k) => inp(k, k === 'alturaTopo' ? num(c.alturaTopo, 0.151, 0.02, 0.3) : c[k])).join('')
      + '<label class="map-panel-field"><span>Cor do fundo</span><input type="color" data-pl369="fundo" value="' + esc(c.fundo) + '"></label>'
      + '<label class="map-panel-field"><span>Cor do desenho</span><input type="color" data-pl369="desenho" value="' + esc(c.desenho) + '"></label>'
      + (c.baixo ? '<label class="map-panel-field"><span>Cor da parte de baixo</span><input type="color" data-pl369="baixo" value="' + esc(c.baixo) + '"></label>' : '')
      + (p.forma !== 'folha' ? '<label class="map-panel-field"><span>Fixação</span><select data-pl369="fixacao"><option value="fita"' + (c.fixacao !== 'parafusos' ? ' selected' : '') + '>Fita dupla face (não aparece)</option><option value="parafusos"' + (c.fixacao === 'parafusos' ? ' selected' : '') + '>Parafusos</option></select></label>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-pl369="foto"' + (c.foto ? ' checked' : '') + '> Fotoluminescente (brilha no escuro)</label>' : '')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn btn-sm" data-pl369b="escritorio" title="Abre o editor do Escritório (Documento, Planilha, Desenho, Imagem) com esta placa; ✔ Aplicar no objeto grava a face">✏️ Editar no Escritório</button>'
      + (img ? '<button type="button" class="btn btn-sm" data-pl369b="padrao" title="Descarta o que foi feito no Escritório e volta ao desenho gerado pelas opções">↺ Desenho padrão</button>' : '') + '</div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">' + (img ? 'A face usa o desenho feito no Escritório (as opções acima valem para o desenho padrão).' : 'O desenho sai das opções acima; Largura × Altura × Profundidade do objeto mudam a placa inteira.') + '</div></div>';
  }
  function wirePlaca(pn, o, ctx, salvar) {
    const gravar = (patch) => { try { salvar(patch); } catch (e) { console.warn(e); } };
    pn.querySelectorAll('[data-pl369]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.pl369, cur = Object.assign({}, o.placa369 || {});
      cur[k] = el.type === 'checkbox' ? el.checked : k === 'alturaTopo' ? num(el.value, 0.151, 0.02, 0.3) : String(el.value).replace(/\\n/g, '\n');
      o.placa369 = cur; gravar({ placa369: cur });
    }));
    pn.querySelector('[data-pl369b="padrao"]')?.addEventListener('click', () => { o.conteudo369 = null; gravar({ conteudo369: null }); });
    pn.querySelector('[data-pl369b="escritorio"]')?.addEventListener('click', () => {
      const EC = window.EditorConteudo; if (!EC || !EC.abrir) { try { Utils.toast('O Escritório ainda não carregou.', { type: 'warn' }); } catch (e) { /* ignora */ } return; }
      const { p } = cfgPlaca(o), W = +o.largura || p.w, H = +o.altura || p.h;
      /* sem conteúdo próprio: o editor abre com o desenho atual (aba Imagem), para trocar por um Documento/Desenho ou carregar outra imagem */
      const proxy = Object.assign({}, o); if (!(o.conteudo369 && (o.conteudo369.dataUrl || o.conteudo369.doc))) proxy.conteudo369 = { dataUrl: canvasPlaca(o, W, H).toDataURL('image/png') };
      EC.abrir({ obj: proxy, face: 'conteudo369', largura: W, altura: H, salvar: (cont) => { o.conteudo369 = cont; gravar({ conteudo369: cont }); } });
    });
  }

  /* ═════════════════════════ PADRÕES DE PLUGUE / TOMADA ═════════════════════════ */
  const PADROES = [
    ['antigo', 'Antigo — 2 pinos chatos + terra redondo (tipo NEMA 5-15)'],
    ['nbr10', 'NBR 14136 10 A — 3 pinos redondos de 4 mm (padrão brasileiro atual)'],
    ['nbr20', 'NBR 14136 20 A — 3 pinos redondos de 4,8 mm'],
    ['schuko', 'Schuko (CEE 7/4) — 2 pinos redondos e terra lateral'],
    ['iec309', 'Industrial IEC 60309 2P+T 16 A (azul, 220 V)'],
  ];
  const ROT_PAD = Object.fromEntries(PADROES.map(([k, r]) => [k, r.split(' — ')[0]]));
  /** o plugue `pl` encaixa na tomada `tm`? (plugue de 10 A entra na tomada de 20 A; o contrário, não) */
  const encaixa = (pl, tm) => pl === tm || (pl === 'nbr10' && tm === 'nbr20');
  const padTomadaApp = (tipo) => (tipo === 'tomada-20a' ? 'nbr20' : 'nbr10');

  /** furos/pinos de um padrão na face (plano XY; normal +z), centro (x, y, z); pino = true desenha pinos saindo para +z */
  function contatos(P, K, pad, x, y, z, pino, esc) {
    const s = esc || 1, mP = pino ? K.metal(0xc9b37a, 0.3) : K.plastico(0x111111, 0.8), L = pino ? 0.018 : 0.0012, zc = z + L / 2, rx = Math.PI / 2;
    const redondo = (dx, dy, r) => P.cil(r, r, L, x + dx * s, y + dy * s, zc, mP, { seg: 10, rx });
    if (pad === 'antigo') { [-1, 1].forEach((k) => P.caixa(0.0018, 0.0065, L, x + k * 0.0064 * s, y + 0.003 * s, zc, mP, { semArred: true })); redondo(0, -0.008, 0.0024); }
    else if (pad === 'nbr10' || pad === 'nbr20') { const r = pad === 'nbr20' ? 0.0024 : 0.002; redondo(-0.0095, 0.002, r); redondo(0.0095, 0.002, r); redondo(0, -0.0035, r); }
    else if (pad === 'schuko') { redondo(-0.0095, 0, 0.0024); redondo(0.0095, 0, 0.0024); }
    else if (pad === 'iec309') { [[-0.012, 0.006], [0.012, 0.006], [0, -0.014]].forEach(([dx, dy], i) => redondo(dx, dy, i === 2 ? 0.0032 : 0.0025)); }
  }
  /** plugue deitado no chão, pinos para −x local da mesa; (x, y, z) = centro do corpo */
  function plugue(P, K, pad, x, y, z, cor) {
    const mC = K.plastico(cor || (pad === 'iec309' ? 0x1f5fbf : pad === 'antigo' ? 0x9a9c98 : 0x2a2a2a), 0.5);
    const g = P.sub(x, y, z, { ry: -Math.PI / 2 }, (Q) => {
      if (pad === 'iec309') { Q.cil(0.026, 0.026, 0.06, 0, 0, -0.01, mC, { seg: 20, rx: Math.PI / 2 }); Q.cil(0.022, 0.022, 0.006, 0, 0, 0.023, K.plastico(0x1d1d1d, 0.6), { seg: 20, rx: Math.PI / 2 }); }
      else if (pad === 'antigo') { Q.cil(0.022, 0.022, 0.024, 0, 0, -0.004, mC, { seg: 24, rx: Math.PI / 2, sx: 1.08 }); Q.caixa(0.024, 0.018, 0.03, 0, 0, -0.026, mC, { r: 0.006 }); Q.cil(0.004, 0.004, 0.0015, 0, 0.0095, -0.004, K.plastico(0x555555, 0.5), { seg: 10 }); }
      else if (pad === 'schuko') { Q.cil(0.019, 0.019, 0.02, 0, 0, -0.004, mC, { seg: 24, rx: Math.PI / 2 }); Q.caixa(0.022, 0.016, 0.028, 0, 0, -0.026, mC, { r: 0.006 }); }
      else { Q.caixa(0.034, 0.03, 0.028, 0, 0, -0.008, mC, { r: 0.006 }); Q.caixa(0.022, 0.016, 0.022, 0, 0, -0.03, mC, { r: 0.005 }); }
      contatos(Q, K, pad, 0, 0, pad === 'iec309' ? 0.02 : 0.008, true);
    });
    return g;
  }

  /* tomada (tipo 'tomada369'): a boca fica em (0; 0,06; ~0,02), onde o simulador de PC põe a porta de uma tomada */
  const cfgTom = (o) => Object.assign({ padrao: 'antigo', eletroduto: 1.2 }, (o && o.tom369) || {});
  function bocaTomada(P, K, pad, y, zFace) {
    const creme = K.plastico(0xe9e2c8, 0.5), branco = K.plastico(0xf2f2ee, 0.45);
    if (pad === 'iec309') { P.cil(0.03, 0.03, 0.05, 0, y, zFace + 0.025, K.plastico(0x1f5fbf, 0.5), { seg: 22, rx: Math.PI / 2 }); P.caixa(0.064, 0.012, 0.05, 0, y + 0.034, zFace + 0.03, K.plastico(0x1f5fbf, 0.5), { r: 0.004, rx: -0.5 }); contatos(P, K, pad, 0, y, zFace + 0.0505, false); return zFace + 0.05; }
    if (pad === 'antigo') { P.cil(0.03, 0.03, 0.016, 0, y, zFace + 0.008, creme, { seg: 26, rx: Math.PI / 2, sx: 0.82 }); contatos(P, K, pad, 0, y, zFace + 0.0161, false); return zFace + 0.016; }
    P.caixa(0.05, 0.05, 0.012, 0, y, zFace + 0.006, branco, { r: 0.005 }); P.cil(0.021, 0.021, 0.004, 0, y, zFace + 0.0105, K.plastico(0xd8d8d4, 0.5), { seg: 24, rx: Math.PI / 2 }); contatos(P, K, pad, 0, y, zFace + 0.0126, false); return zFace + 0.0125;
  }
  function tomPendente(P, ctx) {
    const { K, obj } = ctx, c = cfgTom(obj), mad = K.madeira(0x8a5a33), cinza = K.metal(0x8e9399, 0.45), Lc = num(c.eletroduto, 1.2, 0, 6);
    P.caixa(0.095, 0.13, 0.02, 0, 0.065, -0.01, mad, { r: 0.004 });   /* tábua de madeira (foto) */
    P.cil(0.011, 0.011, Lc + 0.03, 0, 0.13 + Lc / 2 - 0.015, -0.01, cinza, { seg: 12 });   /* eletroduto até o teto */
    if (Lc > 0.05) P.cil(0.03, 0.03, 0.006, 0, 0.13 + Lc - 0.003, -0.01, cinza, { seg: 16 });   /* canopla/fixação no teto (perfilado) */
    bocaTomada(P, K, c.padrao, 0.06, 0);
  }
  function tomSobrepor(P, ctx) { const { K, obj } = ctx, c = cfgTom(obj); P.caixa(0.08, 0.12, 0.04, 0, 0.06, -0.01, K.plastico(0xe6e6e2, 0.55), { r: 0.006 }); P.cil(0.01, 0.01, 0.3, 0, 0.27, -0.01, K.plastico(0xe6e6e2, 0.55), { seg: 10 }); bocaTomada(P, K, c.padrao, 0.06, 0.01); }
  function tomPiso(P, ctx) { const { K, obj } = ctx, c = cfgTom(obj), mI = K.metal(0xb9bdc2, 0.3); P.caixa(0.12, 0.012, 0.12, 0, 0.006, 0, mI, { r: 0.004 }); P.caixa(0.09, 0.1, 0.05, 0, 0.06, -0.02, mI, { r: 0.006 }); bocaTomada(P, K, c.padrao, 0.06, 0.005); }

  /* ═════════════════════════ MESAS 25/26: plugue, gancho e cabo enrolado ═════════════════════════ */
  const R6 = () => window.ODMobiliarioReal6;
  const cfgPlugue = (o) => Object.assign({ plugue: 'antigo', gancho: true, enrolado: false }, (o && o.tomadasMesa) || {});
  /** chamado por desenharTomadas (od-mobiliario-real6.js) no lugar do cabo de força + plugue antigos */
  function caboMesa(P, c, M, g, jx, yJ, jz, cabo, pp) {
    const { K, obj } = c, cf = cfgPlugue(obj), px = g.xA - g.leg / 2, pz = -(g.zA - g.leg) + 0.012, xL = px - g.leg / 2 - 0.008, mG = K.metal(0xb8bcc1, 0.35), yG = 0.45;
    if (cf.gancho) {   /* gancho de chapa na perna (foto "gancho para colocar o cabo") */
      const hx = xL - 0.004, hz = pz + 0.02; M.box(hx - 0.003, hx, yG - 0.03, yG + 0.03, hz - 0.008, hz + 0.008, mG, { semArred: true });
      P.tubo([[hx * M.sx, (yG - 0.02) * M.sy, hz * M.sz], [(hx - 0.03) * M.sx, (yG - 0.035) * M.sy, hz * M.sz], [(hx - 0.045) * M.sx, (yG - 0.01) * M.sy, hz * M.sz]], 0.003, mG, { curvo: true, seg: 6 });
    }
    if (cf.enrolado && cf.gancho) {
      cabo([[jx, yJ - 0.02, jz], [xL, yJ - 0.02, pz], [xL, yG + 0.02, pz], [xL - 0.035, yG - 0.025, pz + 0.02]], pp, 0.004);
      const cx = (xL - 0.04) * M.sx, cz = (pz + 0.02) * M.sz; for (let i = 0; i < 4; i++) P.toro(0.1 + i * 0.006, 0.0042, cx, (yG - 0.12) * M.sy, cz + i * 0.004, pp, { seg: 28, segT: 6, ry: Math.PI / 2, sy: 1.25 });
      P.tubo([[cx, (yG - 0.22) * M.sy, cz], [cx - 0.02, (yG - 0.3) * M.sy, cz + 0.02], [cx - 0.02, (yG - 0.36) * M.sy, cz + 0.03]], 0.004, pp, { curvo: true, seg: 6 });
      plugue(P, K, cf.plugue, cx - 0.02, (yG - 0.38) * M.sy, cz + 0.03, null).rotation.z = -Math.PI / 2;
      return;
    }
    cabo([[jx, yJ - 0.02, jz], [xL, yJ - 0.02, pz], [xL, 0.08, pz], [px - g.leg / 2 - 0.05, 0.012, pz - 0.06], [px - g.leg / 2 - 0.12, 0.012, pz - 0.12]], pp, 0.004);
    plugue(P, K, cf.plugue, (px - g.leg / 2 - 0.135) * M.sx, 0.016, (pz - 0.12) * M.sz);
  }
  /** posição (mundo, no mapa) do plugue de uma mesa → onde colocar a tomada */
  function poseDoPlugue(o) {
    const P6 = R6(); if (!P6 || !P6.portasMesa) return null; const pt = P6.portasMesa(o).find((q) => q.id === 'ac'); if (!pt) return null;
    const ry = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), lx = pt.local[0], lz = pt.local[2];
    return { x: o.x + lx * Math.cos(ry) + lz * Math.sin(ry), y: o.y - lx * Math.sin(ry) + lz * Math.cos(ry), angulo: o.angulo || 0 };
  }
  function colocarTomada(o) {
    const M = window.MapView, map = (M && M._map) || (window.View3D && View3D._map); if (!map || !window.Mapping) return;
    const p = poseDoPlugue(o); if (!p) return; const cf = cfgPlugue(o);
    const t = Mapping.addObject(map, p.x - 0.25 * Math.cos(o.angulo || 0), p.y - 0.25 * Math.sin(o.angulo || 0), 'tomada369', { layerId: o.layerId, piso: o.piso || 0, nome: 'Tomada do cabo da ' + (o.nome || 'mesa') });
    t.modelo = 'pendente'; const md = ObjDet.REG.tomada369.modelos.pendente; t.largura = md.w; t.profundidade = md.d; t.altura = md.h; t.elevacao = 1.0; t.tom369 = { padrao: cf.plugue, eletroduto: 1.6 }; t.angulo = o.angulo || 0;
    try { M && M._saveMap && M._saveMap('Colocar tomada do plugue'); } catch (e) { /* ignora */ }
    try { if (M && M.requestRender) M.requestRender(); } catch (e) { /* ignora */ }
    let ok = null; try { const S = window.PCSim; if (S && S.conectar && !S.caboNaPorta(map, o.id, 'ac')) ok = S.conectar({ obj: o.id, porta: 'ac' }, { obj: t.id, porta: 's1' }, { avisar: false }); } catch (e) { /* ignora */ }
    try { Utils.toast('🔌 Tomada ' + ROT_PAD[cf.plugue] + ' colocada ao lado da mesa' + (ok && ok.ok ? ' e o cabo de força ligado nela.' : (ok && ok.motivo ? ' (cabo: ' + ok.motivo + ')' : '.')), { type: 'ok' }); } catch (e) { /* ignora */ }
  }
  function painelMesa(o) {
    const P6 = R6(), OD = window.ObjDet; if (!P6 || !OD) return ''; const mod = OD.modeloDe(o); if (!(mod === 'real_mesa25' || mod === 'real_mesa26')) return '';
    const cf = cfgPlugue(o);
    return '<div class="map-panel-section" id="pg369"><div class="map-panel-section-title">🔌 Plugue do cabo de força</div>'
      + '<label class="map-panel-field" title="O tipo de conexão na ponta do cabo; a tomada tem de ser do mesmo padrão (o plugue de 10 A também entra na tomada de 20 A)"><span>Padrão do plugue</span><select data-pg369="plugue">' + PADROES.map(([v, r]) => '<option value="' + v + '"' + (cf.plugue === v ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-pg369="gancho"' + (cf.gancho ? ' checked' : '') + '> Gancho na perna para o cabo</label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-pg369="enrolado"' + (cf.enrolado ? ' checked' : '') + '> Cabo enrolado no gancho (guardado)</label>'
      + '<button type="button" class="btn btn-sm" data-pg369b="tomada" title="Cria uma tomada pendente com o encaixe deste plugue ao lado da mesa e liga o cabo de força nela (simulador de PC)">➕ Colocar a tomada deste plugue</button></div>';
  }
  function wireMesa(pn, o, ctx, salvar) {
    pn.querySelectorAll('[data-pg369]').forEach((el) => el.addEventListener('change', () => { const P6 = R6(), cur = Object.assign({}, P6 && P6.tomCfg ? P6.tomCfg(o, ObjDet.modeloDe(o)) : {}, o.tomadasMesa || {}); cur[el.dataset.pg369] = el.type === 'checkbox' ? el.checked : el.value; o.tomadasMesa = cur; try { salvar({ tomadasMesa: cur }); } catch (e) { /* ignora */ } }));
    pn.querySelector('[data-pg369b="tomada"]')?.addEventListener('click', () => colocarTomada(o));
  }
  /* o simulador recusa ligar um plugue numa tomada de outro padrão */
  function ligarSimulador() {
    const S = window.PCSim; if (!S || !S.validarCabo || !S.CLASSE) return false; if (S._pad369) return true; S._pad369 = true;
    S.CLASSE.tomada369 = 'tomada';
    const v0 = S.validarCabo;
    S.validarCabo = function (map, a, b) {
      const r = v0.apply(this, arguments); if (r) return r;
      try {
        const oa = this.obj(a.obj, map), ob = this.obj(b.obj, map), ehMesa = (o) => o && o.tipo === 'mesa' && /^real_mesa2[56]$/.test(ObjDet.modeloDe(o));
        const [me, pm, tm] = ehMesa(oa) && a.porta === 'ac' ? [oa, a, ob] : ehMesa(ob) && b.porta === 'ac' ? [ob, b, oa] : [];
        if (!me || !tm) return null; void pm;
        const temPad = tm.tipo === 'tomada369' || (me.tomadasMesa && me.tomadasMesa.plugue); if (!temPad) return null;
        const pl = cfgPlugue(me).plugue, pt = tm.tipo === 'tomada369' ? cfgTom(tm).padrao : this.classeDe(tm.tipo) === 'tomada' ? padTomadaApp(tm.tipo) : null;
        if (pt && !encaixa(pl, pt)) return 'O plugue da mesa (' + ROT_PAD[pl] + ') não encaixa nesta tomada (' + ROT_PAD[pt] + '). Troque o padrão do plugue no painel da mesa ou o da tomada.';
      } catch (e) { /* ignora */ }
      return null;
    };
    return true;
  }

  /* ═════════════════════════ registro ═════════════════════════ */
  function registrar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !CC.reg || !OD || !OD.REG.mesa || !R6()) { if (n < 240) setTimeout(() => registrar(n + 1), 250); return; } if (OD.REG.placa369) return;
    const modelos = {};
    ORDEM.forEach((k) => { const p = PL[k]; if (k === 'andar') return; modelos[k] = { rotulo: p.rotulo, w: p.w, d: p.e, h: p.h, y0: p.y0, build: buildPlaca }; if (k === 'nao_fume') ANDARES.forEach(([ka, ra]) => { modelos[ka] = { rotulo: 'Indicador de andar — ' + ra + ' 19,9 × 19,9 cm, 2 mm (contornos 4,5 / 5 / 5 mm; texto editável)', w: PL.andar.w, d: PL.andar.e, h: PL.andar.h, y0: PL.andar.y0, build: buildPlaca }; }); });
    CC.reg('placa369', { rotulo: 'Placa de sinalização (segurança, andar, sala, banheiro, saída, extintor) — configurável e editável no Escritório', icone: '🪧', cat: 'estrutura', semEmpilhar: true, padrao: 'nao_fume', modelos, painelExtra: painelPlaca, wireExtra: wirePlaca });
    CC.reg('tomada369', { rotulo: 'Tomada do cabo (pendente no eletroduto, de sobrepor, de piso) — padrão antigo, NBR 14136, Schuko, industrial', icone: '🔌', cat: 'eletrica', semEmpilhar: true, padrao: 'pendente', modelos: {
      pendente: { rotulo: 'Pendente no eletroduto do teto, tábua de madeira', w: 0.1, d: 0.06, h: 0.14, y0: 1.0, build: tomPendente },
      sobrepor: { rotulo: 'De sobrepor na parede (caixa e eletroduto aparente)', w: 0.08, d: 0.06, h: 0.12, y0: 0.3, build: tomSobrepor },
      piso: { rotulo: 'Caixa de tomada de piso', w: 0.12, d: 0.12, h: 0.11, build: tomPiso },
    }, painelExtra: (o) => { const c = cfgTom(o); return '<div class="map-panel-section" id="tm369"><div class="map-panel-section-title">🔌 Tomada do cabo</div><label class="map-panel-field"><span>Padrão</span><select data-tm369="padrao">' + PADROES.map(([v, r]) => '<option value="' + v + '"' + (c.padrao === v ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>' + (ObjDet.modeloDe(o) === 'pendente' ? '<label class="map-panel-field"><span>Eletroduto até o teto (m)</span><input type="number" step="any" data-tm369="eletroduto" value="' + c.eletroduto + '"></label>' : '') + '<div style="font-size:11px;opacity:.75">No simulador de PC é uma tomada (ligue o cabo de força com a ferramenta de cabos). Só aceita plugue do mesmo padrão.</div></div>'; },
    wireExtra: (pn, o, ctx, salvar) => pn.querySelectorAll('[data-tm369]').forEach((el) => el.addEventListener('change', () => { const cur = Object.assign({}, o.tom369 || {}); cur[el.dataset.tm369] = el.tagName === 'SELECT' ? el.value : num(el.value, 1.2, 0, 6); o.tom369 = cur; try { salvar({ tom369: cur }); } catch (e) { /* ignora */ } })) });
    /* painel da mesa: depois do de tomadas (encadeado) */
    const d = OD.REG.mesa, h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (o) => (h0 ? (h0(o) || '') : '') + painelMesa(o);
    d.wireExtra = (pn, o, ctx, s) => { if (w0) w0(pn, o, ctx, s); wireMesa(pn, o, ctx, s); };
    if (!ligarSimulador()) { const t = setInterval(() => { if (ligarSimulador()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }
  }
  registrar(0);
  window.Placas369 = { PL, ANDARES, cfgPlaca, canvasPlaca, texturaPlaca };
  window.Plugue369 = { PADROES, encaixa, plugue, caboMesa, colocarTomada, poseDoPlugue, cfgPlugue, cfgTom };
})();
