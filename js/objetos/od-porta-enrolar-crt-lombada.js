/* =====================================================================================================================
 * js/objetos/od-porta-enrolar-crt-lombada.js — [293ª rodada, 26/10/2026] PORTA DE ENROLAR DE LOJA · MONITOR DE TUBO (CRT) · TV DE TUBO · LOMBADA
 *
 * Pedidos (verbatim): "-portas metálicas recolhíveis, as mesmas que tem em lojas." · "-novos objetos: monitor de pc antigo (de tubo)." ·
 * "-lombada (quebra-molas)." · "Faça um objeto de Televisão antiga (de tubo), também."
 *
 *  • 'porta-enrolar' — porta de aço de enrolar (comércio): cortina de lâminas meia-cana de aço galvanizado (chapa 24 ≈ 0,65 mm), guias
 *    laterais em U, soleira (perfil de base) com puxadores e fechadura, caixa do rolo (bandô) em cima. E abre/fecha: a cortina SOBE rígida
 *    e entra na caixa trecho a trecho (como as lâminas enrolando no tubo), a soleira para logo abaixo da caixa. Modelos: lâmina cega (raiada)
 *    manual com mola (~2,5 s), automatizada com motor e botoeira (~8 s, desce e sobe a ~0,4 m/s) e transvision (lâmina microperfurada —
 *    dá para ver através). Vão livre = largura − 10 cm (guias) × altura − 45 cm (caixa).
 *  • 'monitor-crt' — monitor de PC de tubo 15" e 17" (bege ou grafite): moldura, tela de vidro abaulada, "tubo" (traseira em tronco de
 *    pirâmide), base giratória, botão e LED. E liga/desliga; tela ligada: modo texto (prompt), editor azul ou área de trabalho (marcas e
 *    sistemas fictícios).
 *  • 'tv-crt' — televisor de tubo 14", 20" e 29" (grafite, prata ou "madeira" anos 80) com antena interna em V opcional; E liga/desliga;
 *    canal: barras coloridas, chuvisco (animado) ou telejornal fictício.
 *  • 'lombada' — ondulação transversal (Res. CONTRAN 600/2016): Tipo A (3,70 m de comprimento × 8 cm, até 30 km/h), Tipo B (1,50 m × 8 cm,
 *    até 20 km/h) e redutor de borracha modular (módulos amarelos/pretos, 5 cm). Largura = a da pista (painel). A ALTURA DE VERDADE entra
 *    na física: o personagem sobe e desce o perfil e os carros (suspensão por roda, que amostra o chão) passam por ela; carro dirigido
 *    acima do limite da lombada leva um aviso de pancada.
 * Medidas reais em metros; marcas fictícias. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet, CC = window.CatalogoCasa;
  if (!OD || !CC) return;
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2400 }); } catch (e) { /* ignora */ } };

  /* ─────────────── materiais de tela (MeshBasic com textura de canvas, por motor) ─────────────── */
  const TELAS = new Map();   /* chave → { cv, tex, mat } (uma por três.js) */
  function telaMat(T, chave, w, h, desenhar) {
    let e = TELAS.get(chave);
    if (!e || e.T !== T) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h);
      const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.userData = { odCompartilhado: true };
      const mat = new T.MeshBasicMaterial({ map: tex }); mat.userData = { odCompartilhado: true, telaCrt: chave };
      e = { T, cv, tex, mat, desenhar }; TELAS.set(chave, e);
    }
    return e.mat;
  }
  const linhasVarredura = (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.55); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = v; g.fillRect(0, 0, w, h); };
  const CONTEUDO = {
    dos: (g, w, h) => { g.fillStyle = '#050505'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8c8c8'; g.font = 'bold 15px "Courier New", monospace'; ['NOVADOS versão 3.3', '(C) Sistemas Alvorada 1994', '', 'C:\\>dir /w', ' Volume na unidade C é DISCO_1', ' [JOGOS]  [TEXTOS]  [PLANILHA]', ' AUTOEXEC.BAT  CONFIG.SYS', '      7 arquivo(s)  4.218.880 bytes', '', 'C:\\>_'].forEach((t, i) => g.fillText(t, 14, 26 + i * 21)); linhasVarredura(g, w, h); },
    editor: (g, w, h) => { g.fillStyle = '#0000a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, w, 18); g.fillStyle = '#000'; g.font = 'bold 13px "Courier New", monospace'; g.fillText(' Arquivo  Editar  Buscar  Opções       Ajuda', 4, 14); g.fillStyle = '#ffff55'; g.font = '14px "Courier New", monospace'; ['Relatório mensal — almoxarifado', '', 'Itens catalogados ....... 1.229', 'Itens com etiqueta ...... 1.104', 'Pendentes ...............   125', '', 'Obs.: conferir a sala 12 na segunda.'].forEach((t, i) => g.fillText(t, 14, 44 + i * 20)); g.fillStyle = '#00a8a8'; g.fillRect(0, h - 18, w, 18); g.fillStyle = '#000'; g.font = '12px "Courier New", monospace'; g.fillText(' F1=Ajuda  Lin 7  Col 38', 4, h - 5); linhasVarredura(g, w, h); },
    area: (g, w, h) => { g.fillStyle = '#2a6f6f'; g.fillRect(0, 0, w, h); const ic = (x, y, t, c) => { g.fillStyle = c; g.fillRect(x, y, 26, 22); g.fillStyle = '#fff'; g.font = '10px Arial'; g.fillText(t, x - 4, y + 34); }; ic(16, 14, 'Meu PC', '#d8d8d8'); ic(16, 62, 'Lixeira', '#9aa'); ic(16, 110, 'Textos', '#e8c34a');
      g.fillStyle = '#c0c0c0'; g.fillRect(70, 40, 200, 130); g.fillStyle = '#1a237e'; g.fillRect(73, 43, 194, 16); g.fillStyle = '#fff'; g.font = 'bold 11px Arial'; g.fillText('Calculadora', 78, 55); g.fillStyle = '#e8e8e8'; g.fillRect(80, 66, 180, 18); g.fillStyle = '#000'; g.fillText('1229', 230, 80); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.fillStyle = '#d4d4d4'; g.fillRect(84 + k * 44, 92 + r * 19, 38, 15); g.fillStyle = '#000'; g.fillText('789/456*123-0.=+'[r * 4 + k], 99 + k * 44, 104 + r * 19); }
      g.fillStyle = '#c0c0c0'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#d8d8d8'; g.fillRect(3, h - 19, 54, 16); g.fillStyle = '#000'; g.font = 'bold 11px Arial'; g.fillText('Iniciar', 10, h - 7); g.fillText('10:42', w - 40, h - 7); linhasVarredura(g, w, h); },
    barras: (g, w, h) => { const c = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; c.forEach((x, i) => { g.fillStyle = x; g.fillRect(i * w / 7, 0, w / 7 + 1, h * 0.72); }); ['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'].forEach((x, i) => { g.fillStyle = x; g.fillRect(i * w / 7, h * 0.72, w / 7 + 1, h * 0.08); }); g.fillStyle = '#101010'; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.fillText('TV ALVORADA · CANAL 3', w * 0.22, h * 0.93); linhasVarredura(g, w, h); },
    jornal: (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0d2b5c'); gr.addColorStop(1, '#1d5aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#e8c9a8'; g.beginPath(); g.ellipse(w * 0.5, h * 0.42, 34, 42, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(w * 0.5, h * 0.33, 36, 26, 0, Math.PI, 0); g.fill(); g.fillStyle = '#222b3a'; g.fillRect(w * 0.32, h * 0.58, w * 0.36, h * 0.3); g.fillStyle = '#fff'; g.fillRect(w * 0.47, h * 0.58, w * 0.06, h * 0.12);
      g.fillStyle = '#c62828'; g.fillRect(0, h * 0.78, w * 0.3, h * 0.08); g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.fillText('AO VIVO', 8, h * 0.84); g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(0, h * 0.86, w, h * 0.1); g.fillStyle = '#0d2b5c'; g.font = 'bold 13px Arial'; g.fillText('JORNAL DA ALVORADA — previsão: sol entre nuvens, 27 °C', 8, h * 0.93); linhasVarredura(g, w, h); },
    chuvisco: (g, w, h) => { const im = g.createImageData(w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } g.putImageData(im, 0, 0); },
  };
  let chuviscoVisto = 0;
  function animarChuvisco() {
    const e = TELAS.get('crt-chuvisco'); if (!e || performance.now() - chuviscoVisto > 3000) return;
    const ag = performance.now(); if (ag - (e._t || 0) < 66) return; e._t = ag; CONTEUDO.chuvisco(e.cv.getContext('2d'), e.cv.width, e.cv.height); e.tex.needsUpdate = true;
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(animarChuvisco); else document.addEventListener('DOMContentLoaded', () => { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(animarChuvisco); });

  /* ─────────────── geometrias do tubo ─────────────── */
  /** vidro da tela abaulado (calota de raio R): plano subdividido com z = √(R² − x² − y²) − R */
  function telaCurva(T, w, h, R) {
    const g = new T.PlaneGeometry(w, h, 14, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sqrt(Math.max(0, R * R - x * x - y * y)) - R); }
    g.computeVertexNormals(); return g;
  }
  const abaul = (w, h, R) => R - Math.sqrt(Math.max(0, R * R - (w / 2) * (w / 2) - (h / 2) * (h / 2)));
  /** "tubo": tronco de pirâmide da frente (z = 0, wf × hf) até o fundo (z = −len, wb × hb), fundo levantado dy */
  function tronco(T, wf, hf, wb, hb, len, dy) {
    const g = new T.BoxGeometry(wf, hf, len); g.translate(0, 0, -len / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) < -len / 2) { p.setX(i, p.getX(i) * wb / wf); p.setY(i, p.getY(i) * hb / hf + (dy || 0)); }
    g.computeVertexNormals(); return g;
  }

  /* ─────────────── monitor CRT ─────────────── */
  /* [307ª] pedido verbatim: "Sobre o objeto Monitor de tubo, aqui está mais algumas fotos de referência para poder melhorar o modelo 3D: pasta
   * 'monitor de tubo'." — 12 fotos de um monitor de 17" de tela plana (frente, lado, trás, perspectivas, embaixo, conectores). O modelo passou de
   * "moldura + tronco de pirâmide" para:
   *  • BLOCO DA FRENTE (moldura funda, ~7,5 cm) com a tela num rebaixo escuro; moldura mais larga embaixo (marca), modelo no canto de cima,
   *    botões e LED na coluna da direita, o friso curvo no canto de baixo à direita;
   *  • CASCA DE TRÁS feita por PERFIS (seções arredondadas ao longo da profundidade): a "corcunda" — topo reto atrás da moldura que desce numa
   *    curva côncava até ~2/3 da altura —, laterais que afinam para trás, cantos de cima bem arredondados, o lóbulo de cima da traseira com a
   *    marca em relevo e, embaixo, o BLOCO DOS CONECTORES recuado (entrada de energia IEC C14, saída do cabo de vídeo embutido, etiqueta);
   *  • GRADES DE VENTILAÇÃO: as duas faixas de furos redondos das laterais (a de cima acompanha a curva, a de baixo corre rente ao fundo),
   *    as fendas no topo de trás e a grade do fundo;
   *  • BASE GIRATÓRIA redonda (prato com borda chanfrada + pescoço + o disco preso no fundo do monitor);
   *  • CABOS de energia e de vídeo saindo da traseira e deitando na mesa.
   * Medidas do 17" de tela plana: 40,1 × 32,3 × 41 cm a caixa (+ ~4,7 cm da base giratória), ~14,3 kg. Marcas fictícias. A tampa de trás continua sendo a parte 'tampaTras' (E tira). */
  const COR_GAB = { bege: 0xd8d0bb, grafite: 0x2b2d31, prata: 0xb9bcc0, madeira: 0x6b4423, cinza: 0xc9cbc7 };
  const hexCss = (n) => '#' + n.toString(16).padStart(6, '0');
  /** contorno de uma seção (retângulo com cantos de cima raio rT e de baixo rB), n segmentos por canto — sempre 4(n+1) pontos */
  function secao(hw, yb, yt, rT, rB, n) {
    const out = [], h = yt - yb; rT = Math.max(0.001, Math.min(rT, hw * 0.98, h * 0.6)); rB = Math.max(0.001, Math.min(rB, hw * 0.98, h * 0.35));
    const arco = (cx, cy, r, a0, a1) => { for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    arco(hw - rB, yb + rB, rB, -Math.PI / 2, 0); arco(hw - rT, yt - rT, rT, 0, Math.PI / 2); arco(-hw + rT, yt - rT, rT, Math.PI / 2, Math.PI); arco(-hw + rB, yb + rB, rB, Math.PI, Math.PI * 1.5);
    return out;
  }
  /** casca por perfis: est = [{ z, hw, yb, yt, rT, rB }] da frente para trás; fecha o fundo (última seção) */
  function casca(T, est, n) {
    const pos = [], idx = [], aneis = est.map((e) => secao(e.hw, e.yb, e.yt, e.rT, e.rB, n)), m = aneis[0].length;
    aneis.forEach((A, i) => A.forEach(([x, y]) => pos.push(x, y, est[i].z)));
    for (let i = 0; i < aneis.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c2 = (i + 1) * m + (j + 1) % m, d = (i + 1) * m + j; idx.push(a, d, b, b, d, c2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    /* tampa do fundo (normal −z, vértices próprios: aresta viva) */
    const L = aneis[aneis.length - 1], zb = est[est.length - 1].z, cx = L.reduce((s2, p) => s2 + p[0], 0) / m, cy = L.reduce((s2, p) => s2 + p[1], 0) / m, pc = [cx, cy, zb], tp = [];
    for (let j = 0; j < m; j++) { const A = L[j], B = L[(j + 1) % m]; tp.push(...pc, B[0], B[1], zb, A[0], A[1], zb); }
    const gt = new T.BufferGeometry(); gt.setAttribute('position', new T.Float32BufferAttribute(tp, 3)); gt.computeVertexNormals();
    return [g, gt];
  }
  /** textura de furos (transparente), u da frente (0) para trás (1) e v de baixo (0) para cima (1) — `dentro(u, v)` decide onde há furo */
  function texFuros(K, chave, dentro, passo, raio, aspecto) {
    const hh = Math.max(64, Math.min(1024, Math.round(512 / (aspecto || 2))));   /* a textura tem a proporção da peça: furos redondos, não esticados */
    return K.textura('crt307_' + chave + '_' + hh, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(28,30,32,0.92)'; const p = passo || 10, r = raio || 2.7;
      for (let y = p / 2, lin = 0; y < h; y += p * 0.87, lin++) for (let x = p / 2 + (lin % 2 ? p / 2 : 0); x < w; x += p) { if (!dentro(x / w, 1 - y / h)) continue; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    }, 512, hh, { transparent: true, alphaTest: 0.35, roughness: 0.6, depthWrite: false });
  }
  function monitorCrt(P, c, s) {
    const { K, T } = c, o = c.obj || {}, lig = !!o.ligado, gab = (o.gabinete && COR_GAB[o.gabinete]) ? o.gabinete : s.cor, cor = COR_GAB[gab], plast = K.plastico(cor, 0.55), esc = K.plastico(0x1d1f22, 0.6);
    const corBase = gab === 'grafite' ? 0x232528 : gab === 'bege' ? 0xcfc6b0 : 0xbfc1bd, base = K.plastico(corBase, 0.5), cabo = K.borracha(0x111214);
    CC.escalado(P, c, s.w, s.h, s.d, (Q) => {
      const W = s.w, H = s.h, D = s.d, y0 = 0.046, hb = H - y0, yc = y0 + hb / 2, zf = D / 2, zB = -D / 2, FB = 0.075, zA = zf - FB, Lr = zA - zB;
      /* base giratória: prato com borda chanfrada, pescoço e o disco preso no fundo do monitor */
      Q.cil(0.108, 0.115, 0.013, 0, 0.0065, 0.035, base, { seg: 40 });
      Q.cil(0.098, 0.108, 0.004, 0, 0.015, 0.035, base, { seg: 40 });
      Q.cil(0.05, 0.058, 0.022, 0, 0.028, 0.035, K.plastico(gab === 'grafite' ? 0x1b1c1e : 0x9da09c, 0.55), { seg: 28 });
      Q.cil(0.1, 0.1, 0.007, 0, y0 - 0.0035, 0.035, K.plastico(gab === 'grafite' ? 0x26282b : 0xb3b6b2, 0.6), { seg: 36 });
      /* bloco da frente (moldura funda) */
      Q.caixa(W, hb, FB, 0, yc, zf - FB / 2, plast, { r: 0.012 });
      const sw = W * (s.plano ? 0.81 : 0.8), sh = hb * (s.plano ? 0.755 : 0.74), ys = y0 + hb * 0.555, CR = window.CRTFuncional;
      Q.caixa(sw + 0.022, sh + 0.022, 0.006, 0, ys, zf - 0.0005, K.plastico(gab === 'grafite' ? 0x141517 : 0x8d908c, 0.5));   /* rebaixo em volta do vidro */
      Q.caixa(sw + 0.006, sh + 0.006, 0.006, 0, ys, zf + 0.0012, esc);
      /* casca de trás por perfis: a corcunda (topo reto, curva côncava, topo de trás a ~2/3 da altura), laterais afinando, o lóbulo de cima da traseira */
      const yTop = y0 + hb * 0.985, yRear = y0 + hb * (s.plano ? 0.665 : 0.62), yLob = y0 + hb * 0.3, ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
      const hwDe = (t) => (W / 2) * (0.965 - 0.2 * t), ytDe = (t) => (t < 0.2 ? yTop : t < 0.56 ? yTop - (yTop - (yRear + 0.012)) * ease((t - 0.2) / 0.36) : yRear + 0.012 - 0.012 * (t - 0.56) / 0.44);
      const ts = [0, 0.08, 0.16, 0.22, 0.28, 0.34, 0.4, 0.46, 0.52, 0.58, 0.66, 0.74, 0.8, 0.8005, 0.86, 0.93, 1];
      const est = ts.map((t) => ({ z: zA - t * Lr, hw: hwDe(t), yb: t < 0.8 ? y0 + 0.006 : yLob, yt: ytDe(t), rT: 0.018 + 0.05 * Math.min(1, t / 0.6), rB: 0.012 }));
      const usarTampa = !(o.tampaTrasFora && CR);
      const cascaTras = (R) => {
        casca(T, est, 6).forEach((g) => R.add(g, plast, 0, 0, 0));
        /* bloco dos conectores, recuado 2,2 cm sob o lóbulo de trás */
        const zLb0 = zA - 0.8 * Lr + 0.01, zLb1 = zB + 0.022, wLb = 2 * hwDe(0.9) * 0.94, hLb = yLob - y0 - 0.006 + 0.004;
        R.caixa(wLb, hLb, zLb0 - zLb1, 0, y0 + 0.006 + hLb / 2, (zLb0 + zLb1) / 2, plast, { r: 0.006 });
        const zt = zLb1 - 0.0008, yl = y0 + 0.006 + hLb * 0.45;
        R.caixa(0.036, 0.027, 0.004, -wLb * 0.3, yl, zt - 0.001, esc, { r: 0.004 });   /* entrada de energia IEC C14 */
        [-0.0075, 0, 0.0075].forEach((dx, k) => R.caixa(0.0024, 0.006, 0.006, -wLb * 0.3 + dx, yl + (k === 1 ? 0.004 : -0.002), zt - 0.003, K.metal(0xb8b2a0, 0.4)));
        R.caixa(0.03, 0.036, 0.005, wLb * 0.02, yl - 0.004, zt - 0.0012, esc, { r: 0.003 });   /* saída do cabo de vídeo (embutido) */
        R.plano(0.1, 0.06, wLb * 0.3, yl + 0.006, zt - 0.0005, CC.rotulo(K, 'crt307-etq', { fundo: '#f4f4f0', nome: 'LUMAVISTA', cor: '#222', sub: 'Color Display Unit · 100-240V ~ 60/50Hz 1.2A', tam: 0.18, nomeY: 0.22, subY: 0.45, tamSub: 0.07, w: 256, h: 160,
          desenho: (g, w2, h2) => { g.fillStyle = '#111'; for (let x = w2 * 0.1; x < w2 * 0.62; x += 3 + (x * 7 % 3)) g.fillRect(x, h2 * 0.66, 1.6, h2 * 0.2); g.strokeStyle = '#555'; g.strokeRect(2, 2, w2 - 4, h2 - 4); } }), { ry: Math.PI });
        R.plano(0.13, 0.022, -wLb * 0.1, y0 + 0.006 + hLb * 0.82, zt - 0.0004, K.textura('crt307-aviso', (g, w2, h2) => { g.fillStyle = hexCss(cor); g.fillRect(0, 0, w2, h2); g.fillStyle = 'rgba(0,0,0,0.25)'; g.font = 'bold ' + Math.round(h2 * 0.32) + 'px Arial'; g.fillText('CAUTION  TO PREVENT ELECTRIC SHOCK, DO NOT REMOVE COVER', 6, h2 * 0.42); g.fillText('ATTENTION  RISQUE DE CHOC ÉLECTRIQUE — NE PAS OUVRIR', 6, h2 * 0.85); }, 512, 64), { ry: Math.PI });
        /* traseira do lóbulo de cima: marca em relevo, furo e selo */
        const yR = (yLob + est[est.length - 1].yt) / 2, wR = 2 * hwDe(1) * 0.8;
        R.plano(wR, (est[est.length - 1].yt - yLob) * 0.8, 0, yR, zB - 0.0006, K.textura('crt307-tras-' + gab, (g, w2, h2) => { g.fillStyle = hexCss(cor); g.fillRect(0, 0, w2, h2); g.textAlign = 'center'; g.font = '900 ' + Math.round(h2 * 0.2) + 'px "Arial Black", Arial'; g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillText('LUMAVISTA', w2 / 2 - 1, h2 * 0.36 - 1); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillText('LUMAVISTA', w2 / 2 + 1.5, h2 * 0.36 + 1.5); g.fillStyle = hexCss(cor); g.fillText('LUMAVISTA', w2 / 2, h2 * 0.36); g.fillStyle = 'rgba(20,20,20,0.75)'; g.beginPath(); g.arc(w2 / 2, h2 * 0.62, 3, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f2f2ee'; g.fillRect(w2 * 0.86, h2 * 0.5, w2 * 0.08, h2 * 0.12); }, 512, 256), { ry: Math.PI });
        /* furos das laterais: faixa de cima acompanhando a curva e faixa de baixo rente ao fundo */
        const t0 = 0.05, t1 = 0.97, zc = zA - (t0 + t1) / 2 * Lr, comp = (t1 - t0) * Lr, yv0 = y0 + 0.012, yv1 = yTop - 0.03, hv = yv1 - yv0;
        const dentro = (u, v) => { const t = t0 + (t1 - t0) * u, yy = yv0 + v * hv, topo = ytDe(t) - 0.035; const cima = yy < topo && yy > topo - hb * 0.15 && t > 0.24; const baixo = t > 0.42 && t < 0.785 && yy > y0 + hb * 0.06 && yy < y0 + hb * 0.27 && yy < topo - 0.03; return cima || baixo; };
        /* o plano de cada lado acompanha a lateral que afina para trás (ângulo `ang`); o da esquerda usa a textura espelhada (sem inverter a face) */
        const dhw = hwDe(t0) - hwDe(t1), ang = Math.atan2(dhw, comp), hwm = (hwDe(t0) + hwDe(t1)) / 2;
        const mfD = texFuros(K, 'ladoD', dentro, 13, 3.4, comp / hv), mfE = texFuros(K, 'ladoE', (u, v) => dentro(1 - u, v), 13, 3.4, comp / hv);
        /* [350ª] "furos reais × textura": com obj.furosReais350 os furos das laterais viram GEOMETRIA (cada furo um poço escuro de 3 mm de
           fundo, com parede e fundo — sombra e profundidade de verdade ao olhar de perto); sem ela, a textura de sempre (mais leve) */
        if (o.furosReais350) {
          const wq = comp / Math.cos(ang), furos = (msk) => { const pxl = wq / 512, hh = Math.max(64, Math.min(1024, Math.round(512 / (comp / hv)))), p = 13, r = 3.4 * pxl, pos = [], base = new T.CylinderGeometry(r, r, 0.003, 10, 1, true).toNonIndexed(), fundo = new T.CircleGeometry(r, 10).toNonIndexed(); base.rotateX(Math.PI / 2); base.translate(0, 0, -0.0015); fundo.translate(0, 0, -0.003);
            const pb = base.attributes.position.array, pf = fundo.attributes.position.array;
            for (let y = p / 2, lin = 0; y < hh; y += p * 0.87, lin++) for (let x = p / 2 + (lin % 2 ? p / 2 : 0); x < 512; x += p) { if (!msk(x / 512, 1 - y / hh)) continue; const cx = x * pxl - wq / 2, cy = (1 - y / hh) * hv - hv / 2; for (let i = 0; i < pb.length; i += 3) pos.push(pb[i] + cx, pb[i + 1] + cy, pb[i + 2]); for (let i = 0; i < pf.length; i += 3) pos.push(pf[i] + cx, pf[i + 1] + cy, pf[i + 2]); }
            const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
          const escuro = K.plastico(0x141517, 0.7);
          R.add(furos(dentro), escuro, hwm + 0.0004, yv0 + hv / 2, zc, { ry: Math.PI / 2 + ang });
          R.add(furos((u, v) => dentro(1 - u, v)), escuro, -(hwm + 0.0004), yv0 + hv / 2, zc, { ry: -(Math.PI / 2 + ang) });
        } else {
          R.plano(comp / Math.cos(ang), hv, hwm + 0.0012, yv0 + hv / 2, zc, mfD, { ry: Math.PI / 2 + ang });
          R.plano(comp / Math.cos(ang), hv, -(hwm + 0.0012), yv0 + hv / 2, zc, mfE, { ry: -(Math.PI / 2 + ang) });
        }
        /* fendas no topo de trás e grade do fundo */
        const yT = est[est.length - 2].yt + 0.0012, wT = 2 * (hwDe(0.86) - 0.05);
        R.plano(wT, Lr * 0.3, 0, yT, zA - 0.82 * Lr, K.textura('crt307-fendas', (g, w2, h2) => { g.clearRect(0, 0, w2, h2); g.fillStyle = 'rgba(28,30,32,0.9)'; for (let y = 10; y < h2 - 8; y += 22) for (let x = 14; x < w2 - 40; x += 46) g.fillRect(x, y, 34, 7); }, 512, 256, { transparent: true, alphaTest: 0.35, depthWrite: false }), { rx: -Math.PI / 2 });
        R.plano(2 * hwDe(0.4) * 0.8, Lr * 0.55, 0, y0 + 0.0055, zA - 0.4 * Lr, K.textura('crt307-fundo', (g, w2, h2) => { g.clearRect(0, 0, w2, h2); g.fillStyle = 'rgba(28,30,32,0.85)'; for (let y = 8; y < h2 - 8; y += 18) for (let x = 10; x < w2 - 30; x += 40) g.fillRect(x, y, 28, 6); }, 512, 256, { transparent: true, alphaTest: 0.35, depthWrite: false }), { rx: Math.PI / 2 });
      };
      if (usarTampa) Q.sub(0, 0, 0, { parte: 'tampaTras' }, cascaTras);
      /* [323ª] "Ao desligar a gravidade [...] e ir olhar dentro dos objetos, o que está dentro deve ser renderizado": com a câmera dentro do aparelho
         (js/objetos/ver-por-dentro.js marca o._dentro323), o interior aparece também com a tampa no lugar */
      /* [350ª] pedido: "CRT: tampa traseira solta duplicada; plaquinhas dos cantos com pinos para fora". CAUSA: o `else` daqui valia também com a
         tampa NO LUGAR (só o caso "câmera dentro" era tratado antes) — todo monitor de tubo desenhava, além da tampa, o interior inteiro (as
         orelhas de fixação do tubo nos 4 cantos, com os parafusos atravessando a casca) e uma 2ª tampa solta ao lado. Agora o interior e a tampa
         solta só aparecem com a tampa retirada (ou com a câmera dentro do aparelho). */
      if (usarTampa && o._dentro323 && CR) CR.interior(Q, c, { W, H, D, zf: zf - 0.02, ys, sw: W * (s.plano ? 0.81 : 0.8), sh: hb * (s.plano ? 0.755 : 0.74), yBase: y0 + 0.004, tv: false, lig });
      else if (!usarTampa && CR) { CR.interior(Q, c, { W, H, D, zf: zf - 0.02, ys, sw, sh, yBase: y0 + 0.004, tv: false, lig }); CR.tampaSolta(Q, c, W * 0.95, hb * 0.93, W * 0.5, hb * 0.52, D - 0.055, D, cor); }
      /* tela (plana no modelo de tela plana; abaulada nos antigos) */
      const usaPc = CR && o.entradaPc !== 'nenhuma' && (o.entradaPc || !o.tela);
      const mt = lig ? (usaPc ? CR.telaMat(T, o, 'monitor', c) : telaMat(T, 'crt-' + (CONTEUDO[o.tela] ? o.tela : 'dos'), 320, 240, CONTEUDO[CONTEUDO[o.tela] ? o.tela : 'dos'])) : K.brilho(0x1b2522);
      const Rv = s.plano ? 9 : 1.8;
      Q.add(telaCurva(T, sw, sh, Rv), mt, 0, ys, zf + 0.0035 + abaul(sw, sh, Rv));
      /* marca embaixo, modelo no canto de cima, friso curvo, botões e LED na coluna da direita */
      Q.plano(0.085, 0.014, 0, y0 + hb * 0.075, zf + 0.0012, CC.rotulo(K, 'crt-marca307-' + gab, { fundo: hexCss(cor), nome: 'LUMAVISTA', cor: gab === 'grafite' ? '#d0d0d0' : '#2f3236', w: 256, h: 44, tam: 0.62, nomeY: 0.55 }));
      Q.plano(0.07, 0.01, -W / 2 + 0.06, y0 + hb * 0.955, zf + 0.0012, CC.rotulo(K, 'crt-modelo307-' + gab, { fundo: hexCss(cor), nome: s.plano ? 'VistaPlana 794' : 'VistaMax 17', cor: gab === 'grafite' ? '#c8c8c8' : '#4a4d52', w: 256, h: 36, tam: 0.6, nomeY: 0.55 }));
      Q.tubo([[W * 0.06, y0 + hb * 0.03, zf + 0.0006], [W * 0.25, y0 + hb * 0.05, zf + 0.0006], [W * 0.42, y0 + hb * 0.085, zf + 0.0006], [W * 0.475, y0 + hb * 0.12, zf + 0.0006]], 0.0009, K.plastico(gab === 'grafite' ? 0x3a3c40 : 0xa9aca8, 0.5), { curvo: true, seg: 5 });
      const xb = W / 2 - (W - sw) / 4;
      Q.caixa(0.011, 0.006, 0.003, xb, y0 + hb * 0.115, zf + 0.001, K.plastico(gab === 'grafite' ? 0x101113 : 0x8f928e, 0.5), { parte: 'ligar', r: 0.0015 });   /* botão liga */
      Q.esfera(0.0024, xb, y0 + hb * 0.16, zf + 0.0012, lig ? K.led(0x22c55e) : K.plastico(0x5a3d0c, 0.4), { seg: 8, segV: 6 });
      [['brilhoMenos', 0], ['brilhoMais', 1], ['degauss', 2]].forEach(([pt, k]) => Q.sub(0, 0, 0, { parte: pt }, (R) => R.cil(0.0022, 0.0022, 0.003, xb, y0 + hb * (0.36 + k * 0.05), zf + 0.001, K.plastico(gab === 'grafite' ? 0x101113 : 0x8f928e, 0.5), { rx: Math.PI / 2, seg: 12 })));   /* [297ª] brilho − / + e DEGAUSS (E) */
      /* cabos de energia e de vídeo saindo da traseira e deitando na mesa */
      const wLb = 2 * hwDe(0.9) * 0.94, zt = zB + 0.022, yl = y0 + 0.006 + (yLob - y0) * 0.45;
      Q.tubo([[-wLb * 0.3, yl, zt - 0.012], [-wLb * 0.3, yl - 0.01, zt - 0.05], [-wLb * 0.36, 0.006, zt - 0.11], [-wLb * 0.55, 0.004, zt - 0.32]], 0.0038, cabo, { cabo: 1, curvo: true, seg: 8 });
      Q.tubo([[wLb * 0.02, yl - 0.004, zt - 0.006], [wLb * 0.03, yl - 0.016, zt - 0.05], [wLb * 0.12, 0.007, zt - 0.12], [wLb * 0.4, 0.005, zt - 0.36]], 0.0045, cabo, { cabo: 1, curvo: true, seg: 8 });
    });
  }
  CC.reg('monitor-crt', { rotulo: 'Monitor de PC antigo (de tubo, CRT)', icone: '🖥️', cat: 'eletronica', modelos: {
    crt15: { rotulo: 'Monitor CRT 15" (13,8" visíveis) — 36 × 37 × 39 cm, ~12 kg', info: 'E liga/desliga (tela: modo texto, editor ou área de trabalho)', w: 0.36, d: 0.39, h: 0.37, build: (P, c) => monitorCrt(P, c, { w: 0.36, h: 0.37, d: 0.39, cor: 'bege' }) },
    crt17: { rotulo: 'Monitor CRT 17" (16" visíveis) — 41 × 41 × 43 cm, ~16 kg', info: 'E liga/desliga', w: 0.41, d: 0.43, h: 0.41, build: (P, c) => monitorCrt(P, c, { w: 0.41, h: 0.41, d: 0.43, cor: 'bege' }) },
    crt17_preto: { rotulo: 'Monitor CRT 17" grafite', info: 'E liga/desliga', w: 0.41, d: 0.43, h: 0.41, build: (P, c) => monitorCrt(P, c, { w: 0.41, h: 0.41, d: 0.43, cor: 'grafite' }) },
    /* [307ª] o das fotos de referência: 17" de tela plana, cinza claro, base giratória redonda, cabo de vídeo embutido */
    crt17_plano: { rotulo: 'Monitor CRT 17" de tela plana (16" visíveis), cinza claro — 40,1 × 37 × 41 cm com a base, ~14,3 kg', info: 'E liga/desliga; tampa de trás sai com E', w: 0.401, d: 0.41, h: 0.37, build: (P, c) => monitorCrt(P, c, { w: 0.401, h: 0.37, d: 0.41, cor: 'cinza', plano: true }) },
  },
  painelExtra: (o) => { const pcs = ((window.View3D && View3D._map) || (window.MapView && MapView._map) || { objects: [] }).objects.filter((x) => window.PCSim && PCSim.HOSTS && PCSim.HOSTS[PCSim.classeObj ? PCSim.classeObj(x) : null] && x.tipo !== 'notebook');
    return '<div class="map-panel-section"><div class="map-panel-section-title">🖥️ Monitor de tubo</div>' + selHtml('crt-ent', 'Entrada VGA (PC)', [['auto', 'automático (PC a até 2,5 m)'], ['nenhuma', 'nenhum (conteúdo fixo abaixo)']].concat(pcs.map((x) => [x.id, x.nome || x.id])), o.entradaPc || (o.tela ? 'nenhuma' : 'auto')) + selHtml('crt-tela', 'Conteúdo fixo (sem PC)', [['dos', 'modo texto (prompt)'], ['editor', 'editor de texto azul'], ['area', 'área de trabalho']], o.tela || 'dos') + selHtml('crt-gab', 'Gabinete', [['', 'do modelo'], ['bege', 'bege'], ['grafite', 'grafite'], ['prata', 'prata'], ['cinza', 'cinza claro']], o.gabinete || '') + '<label class="map-panel-field"><span>Tampa de trás retirada (ver o interior)</span><input type="checkbox" id="crt-tampa"' + (o.tampaTrasFora ? ' checked' : '') + '></label><label class="map-panel-field" title="Furos de ventilação das laterais como geometria (poços de 3 mm, com profundidade de verdade) ou como textura (padrão, mais leve)"><span>Furos reais (geometria)</span><input type="checkbox" id="crt-furos350"' + (o.furosReais350 ? ' checked' : '') + '></label><div style="font-size:11px;opacity:.75">No 3D: E no botão liga/desliga; E nos botões pequenos: brilho − / + e DEGAUSS; E na tampa de trás tira (e na tampa deitada, recoloca).</div></div>'; },
  wireExtra: (panel, obj, ctx, salvar) => { ligarSel(panel, '#crt-ent', (v) => salvar({ entradaPc: v })); ligarSel(panel, '#crt-tela', (v) => salvar({ tela: v })); ligarSel(panel, '#crt-gab', (v) => salvar({ gabinete: v || undefined })); const t = panel.querySelector('#crt-tampa'); if (t) t.addEventListener('change', () => salvar({ tampaTrasFora: t.checked })); const fr = panel.querySelector('#crt-furos350'); if (fr) fr.addEventListener('change', () => salvar({ furosReais350: fr.checked })); } });
  CC.ligavel('monitor-crt', ['ligar o monitor', 'desligar o monitor']);
  { const d = OD.REG['monitor-crt']; if (d) d.ligarSemParte = true; }

  /* [324ª] "Todas as opções devem ter title explicativos resumidos" */
  const TIT324 = { 'tv-canalnum': 'Canal sintonizado: 2, 4, 7, 9 (Canal Saber) e 11 — emissoras fictícias', 'tv-ant': 'Interna (orelha de coelho): pega com chuvisco e fantasma; externa (antena no mastro a até 40 m): limpa; nenhuma: só chiado', 'tv-gab': 'Cor ou material do gabinete', 'crt-ent': 'De onde vem a imagem: o PC mais próximo (até 2,5 m), um PC escolhido ou nenhum', 'crt-tela': 'O que aparece quando não há PC ligado', 'crt-gab': 'Cor do gabinete do monitor' };
  function selHtml(id, rot, ops, val) { return '<label class="map-panel-field"' + (TIT324[id] ? ' title="' + TIT324[id] + '"' : '') + '><span>' + rot + '</span><select id="' + id + '">' + ops.map(([v, t]) => '<option value="' + v + '"' + (v === val ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'; }
  function ligarSel(panel, sel, fn) { const e = panel.querySelector(sel); if (e) e.addEventListener('change', () => fn(e.value)); }

  /* ─────────────── TV de tubo ─────────────── */
  function tvCrt(P, c, s) {
    const { K, T } = c, o = c.obj || {}, lig = !!o.ligado, gab = (o.gabinete && COR_GAB[o.gabinete]) ? o.gabinete : s.cor;
    const cab = gab === 'madeira' ? K.madeira(0x6b4423) : K.plastico(COR_GAB[gab], 0.5), esc = K.plastico(0x18191b, 0.6), frente = gab === 'madeira' ? K.plastico(0x2a2622, 0.5) : cab;
    CC.escalado(P, c, s.w, s.h, s.d, (Q) => {
      const W = s.w, H = s.h, D = s.d, y0 = 0.012, hb = H - y0, zf = D / 2, lat = s.alto ? W * 0.14 : 0;
      /* pés. [378ª] "partes voando": os de trás ficavam fora do aparelho — a tampa afina para trás. Agora acompanham a largura dela e chegam ao fundo */
      const uP = (D - 0.16) / (D - 0.08), xT = W / 2 * (0.94 - 0.39 * uP) - 0.035, hT = y0 + 0.03 * hb + 0.003; [-1, 1].forEach((k) => { Q.caixa(0.04, y0, 0.04, k * (W / 2 - 0.05), y0 / 2, D / 2 - 0.05, esc); Q.caixa(0.04, hT, 0.04, k * xT, hT / 2, -(D / 2 - 0.08), esc); });
      Q.caixa(W, hb, 0.08, 0, y0 + hb / 2, zf - 0.04, frente, { r: 0.012 });   /* gabinete da frente */
      const sw = (W - 2 * lat) * 0.8, sh = sw * 0.75, ys = y0 + hb - 0.04 - sh / 2 - (s.alto ? 0.02 : 0), CR = window.CRTFuncional, dyF = -(hb * 0.94 - hb * 0.6) / 2;
      /* [297ª] tampa de trás com o fundo reto (parte 'tampaTras': E tira; dentro o tubo, o jugo, o flyback, a placa e o sintonizador) */
      if (!(o.tampaTrasFora && CR)) Q.sub(0, 0, 0, { parte: 'tampaTras' }, (R) => R.add(tronco(T, W * 0.94, hb * 0.94, W * 0.55, hb * 0.6, D - 0.08, dyF), cab, 0, y0 + hb / 2, zf - 0.08));
      else { CR.interior(Q, c, { W, H, D, zf: zf - 0.045, ys, sw, sh, yBase: y0 + 0.004, tv: true, lig }); CR.tampaSolta(Q, c, W * 0.94, hb * 0.94, W * 0.55, hb * 0.6, D - 0.08, D, gab === 'madeira' ? 0x6b4423 : COR_GAB[gab]); }
      if (!(o.tampaTrasFora && CR) && o._dentro323 && CR) CR.interior(Q, c, { W, H, D, zf: zf - 0.045, ys, sw, sh, yBase: y0 + 0.004, tv: true, lig });   /* [323ª] câmera dentro da TV (gravidade desligada): o tubo e a placa aparecem */
      if (gab === 'madeira' && !o.tampaTrasFora) { Q.caixa(W + 0.01, 0.02, D * 0.6, 0, H - 0.01, zf - D * 0.3, cab); [-1, 1].forEach((k) => Q.caixa(0.02, hb, D * 0.6, k * (W / 2 + 0.005), y0 + hb / 2, zf - D * 0.3, cab)); }
      Q.caixa(sw + 0.03, sh + 0.03, 0.004, -lat * 0, ys, zf + 0.0005, esc);
      /* [297ª] tela por aparelho: programa do canal + chuvisco/fantasma conforme o sinal da antena (js/objetos/tv-monitor-crt-funcionais.js) */
      const can = CONTEUDO[o.canal] && ['barras', 'jornal', 'chuvisco'].indexOf(o.canal) >= 0 ? o.canal : 'barras';
      if (lig && can === 'chuvisco' && !CR) chuviscoVisto = performance.now() + 1e9;
      const mt = lig ? (CR ? CR.telaMat(T, o, 'tv', c) : telaMat(T, 'crt-' + can, 256, 192, CONTEUDO[can])) : K.brilho(0x1c2321);
      Q.add(telaCurva(T, sw, sh, 2.4), mt, 0, ys, zf + 0.0035 + abaul(sw, sh, 2.4));
      /* painel de baixo: alto-falante, botões, LED e marca */
      const yp = y0 + (ys - sh / 2 - y0) / 2, grade = K.textura('tv-grade', (g, w, h) => { g.fillStyle = '#1d1e20'; g.fillRect(0, 0, w, h); g.fillStyle = '#050505'; for (let y = 3; y < h; y += 6) for (let x = 3; x < w; x += 6) { g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); } }, 64, 64);
      if (s.alto) [-1, 1].forEach((k) => Q.plano(lat * 0.8, hb * 0.7, k * (W / 2 - lat / 2 - 0.01), y0 + hb * 0.48, zf + 0.0008, grade));
      else Q.plano(W * 0.32, Math.max(0.03, (ys - sh / 2 - y0) * 0.55), -W * 0.26, yp, zf + 0.0008, grade);
      Q.caixa(0.02, 0.012, 0.006, W * 0.38, yp, zf + 0.002, esc, { parte: 'ligar' });
      Q.esfera(0.0028, W * 0.31, yp, zf + 0.002, lig ? K.led(0x22c55e) : K.led(0x7f1d1d), { seg: 8, segV: 6 });
      ['volMenos', 'volMais', 'chMenos', 'chMais'].forEach((pt, i) => Q.sub(0, 0, 0, { parte: pt }, (R) => { R.caixa(0.012, 0.008, 0.004, W * 0.06 + i * 0.018, yp, zf + 0.001, esc); R.plano(0.012, 0.005, W * 0.06 + i * 0.018, yp - 0.009, zf + 0.0012, CC.rotulo(K, 'tv-bt-' + pt, { fundo: '#1f2023', nome: ['VOL−', 'VOL+', 'CH▼', 'CH▲'][i], cor: '#d8d8d8', w: 96, h: 40, tam: 0.7, nomeY: 0.62 })); }));   /* [297ª] VOL −/+ e CH ▼/▲ (E) */
      Q.plano(0.08, 0.014, W * 0.12, yp + 0.018, zf + 0.0012, CC.rotulo(K, 'tv-marca-' + gab, { fundo: gab === 'prata' ? '#b9bcc0' : '#1f2023', nome: 'SONORA', cor: gab === 'prata' ? '#2a2a2a' : '#d8d8d8', w: 256, h: 48, tam: 0.6, nomeY: 0.55 }));
      const antTipo = o.antenaTipo || (o.antena === false ? 'nenhuma' : (s.antena ? 'interna' : 'externa'));
      if (antTipo === 'interna') {   /* antena interna em V ("orelha de coelho") — [297ª] E nas hastes abre/fecha (aberta pega melhor) */
        Q.cil(0.045, 0.045, H * 0.16, 0, H * 0.92, -D * 0.15, esc, { seg: 16 }); Q.esfera(0.045, 0, H, -D * 0.15, esc, { seg: 16, segV: 8, thetaL: Math.PI / 2 });   /* [378ª] a tampa de trás desce: a base da antena ficava no ar */
        Q.sub(0, 0, 0, { parte: 'antenaV' }, (R) => [-1, 1].forEach((k) => { const L = 0.42, a = o.antenaAbertura === 'fechada' ? 0.08 : 0.45; R.cil(0.0025, 0.004, L, k * Math.sin(a) * L / 2, H + 0.03 + Math.cos(a) * L / 2, -D * 0.15, K.cromo(), { rz: -k * a, seg: 6 }); R.esfera(0.005, k * Math.sin(a) * L, H + 0.03 + Math.cos(a) * L, -D * 0.15, K.cromo(), { seg: 6, segV: 4 }); }));
      } else if (antTipo === 'externa') {   /* [297ª] cabo coaxial da antena externa entrando atrás (conector F) e descendo */
        Q.cil(0.0045, 0.0045, 0.02, W * 0.31, y0 + 0.03, -D / 2 - 0.006, K.metal(0xc9b37a, 0.3), { rx: Math.PI / 2, seg: 10 });
        Q.tubo([[W * 0.31, y0 + 0.03, -D / 2 - 0.016], [W * 0.31, y0 + 0.02, -D / 2 - 0.06], [W * 0.33, 0.004, -D / 2 - 0.14], [W * 0.45, 0.004, -D / 2 - 0.4]], 0.0032, K.plastico(0xf2f2f2, 0.6), { cabo: 1, curvo: true, seg: 6 });
      }
    });
  }
  CC.reg('tv-crt', { rotulo: 'Televisão antiga (de tubo, CRT)', icone: '📺', cat: 'eletronica', modelos: {
    tv14: { rotulo: 'TV de tubo 14" com antena interna — 37 × 34 × 36 cm, ~9 kg', info: 'E liga/desliga; canal no painel', w: 0.37, d: 0.36, h: 0.34, build: (P, c) => tvCrt(P, c, { w: 0.37, h: 0.34, d: 0.36, cor: 'grafite', antena: true }) },
    tv20: { rotulo: 'TV de tubo 20" com antena interna — 49 × 44 × 46 cm, ~18 kg', info: 'E liga/desliga', w: 0.49, d: 0.46, h: 0.44, build: (P, c) => tvCrt(P, c, { w: 0.49, h: 0.44, d: 0.46, cor: 'prata', antena: true }) },
    tv29: { rotulo: 'TV de tubo 29" tela plana, alto-falantes laterais — 77 × 60 × 52 cm, ~45 kg', info: 'E liga/desliga', w: 0.77, d: 0.52, h: 0.6, build: (P, c) => tvCrt(P, c, { w: 0.77, h: 0.6, d: 0.52, cor: 'grafite', alto: true }) },
    tv20_madeira: { rotulo: 'TV de tubo 20" gabinete de madeira (anos 80)', info: 'E liga/desliga', w: 0.51, d: 0.46, h: 0.45, build: (P, c) => tvCrt(P, c, { w: 0.51, h: 0.45, d: 0.46, cor: 'madeira', antena: true }) },
  },
  painelExtra: (o) => { const CR = window.CRTFuncional, can = CR ? CR.canalDe(o) : { n: 2 }, ant = o.antenaTipo || (o.antena === false || o.canal === 'chuvisco' ? 'nenhuma' : 'interna');
    return '<div class="map-panel-section"><div class="map-panel-section-title">📺 TV de tubo</div>' + selHtml('tv-canalnum', 'Canal', (CR ? CR.CANAIS : []).map((c) => [String(c.n), c.n + ' — ' + c.nome + ' (' + c.mhz.toFixed(2) + ' MHz)']), String(can.n)) + selHtml('tv-ant', 'Antena', [['interna', 'interna (orelha de coelho)'], ['externa', 'externa (Yagi no mastro, cabo coaxial)'], ['nenhuma', 'nenhuma (só chuvisco)']], ant) + selHtml('tv-gab', 'Gabinete', [['', 'do modelo'], ['grafite', 'grafite'], ['prata', 'prata'], ['madeira', 'madeira']], o.gabinete || '') + '<label class="map-panel-field"><span>Volume (0–20)</span><input type="number" id="tv-vol" min="0" max="20" step="1" value="' + (o.volume != null ? o.volume : 12) + '"></label><label class="map-panel-field"><span>Tampa de trás retirada (ver o interior)</span><input type="checkbox" id="tv-tampa"' + (o.tampaTrasFora ? ' checked' : '') + '></label><div style="font-size:11px;opacity:.75">No 3D: E no botão liga/desliga; E nos botões VOL −/+ e CH ▼/▲; E nas hastes da antena abre/fecha; E na tampa de trás tira (na tampa deitada, recoloca). A antena externa precisa de uma "Antena externa de TV" a até 40 m; perto de uma Emissora o sinal melhora.</div></div>'; },
  wireExtra: (panel, obj, ctx, salvar) => { ligarSel(panel, '#tv-canalnum', (v) => salvar({ canalNum: +v, canal: undefined })); ligarSel(panel, '#tv-ant', (v) => salvar({ antenaTipo: v, antena: v === 'interna' ? true : v === 'nenhuma' ? false : obj.antena })); ligarSel(panel, '#tv-gab', (v) => salvar({ gabinete: v || undefined })); const vo = panel.querySelector('#tv-vol'); if (vo) vo.addEventListener('change', () => salvar({ volume: Math.max(0, Math.min(20, +vo.value || 0)) })); const t = panel.querySelector('#tv-tampa'); if (t) t.addEventListener('change', () => salvar({ tampaTrasFora: t.checked })); } });
  CC.ligavel('tv-crt', ['ligar a TV', 'desligar a TV']);
  { const d = OD.REG['tv-crt']; if (d) d.ligarSemParte = true; }

  /* ─────────────── porta de aço de enrolar ─────────────── */
  const PASSO = 0.075;   /* lâmina meia-cana: ~75 mm de passo */
  function texLamina(K, transv) {
    return K.textura(transv ? 'enrolar-transv' : 'enrolar-raiada', (g, w, h) => {
      const n = 3, ph = h / n;
      for (let i = 0; i < n; i++) { const gr = g.createLinearGradient(0, i * ph, 0, (i + 1) * ph); gr.addColorStop(0, '#7f858b'); gr.addColorStop(0.18, '#c9ced3'); gr.addColorStop(0.55, '#a3a9af'); gr.addColorStop(0.86, '#6b7177'); gr.addColorStop(1, '#3f4448'); g.fillStyle = gr; g.fillRect(0, i * ph, w, ph); }
      if (transv) { for (let i = 0; i < n; i++) for (let x = 6; x < w; x += 16) g.clearRect(x, i * ph + ph * 0.32, 9, ph * 0.3); }
    }, 128, 96, transv ? { alphaTest: 0.5, side: K.T.DoubleSide, metalness: 0.55, roughness: 0.45 } : { metalness: 0.55, roughness: 0.45 });
  }
  function portaEnrolar(P, c, s) {
    const { K, W, H, D } = c, cx = s.cx || 0.45, hc = H - cx, vao = W - 0.1, zc = D / 2 - 0.09;   /* cortina perto da frente */
    const galv = K.metal(0xaeb4b9, 0.42), guia = K.metal(0x8f969c, 0.4), pint = s.cor ? K.pintado(s.cor) : galv, esc = K.plastico(0x1d1f22, 0.6);
    const dur = s.motor ? Math.max(3, hc / 0.4) : 2.4, mv = (extra) => Object.assign({ chave: 'porta', tipo: 'enrolar', dur, subida: hc - 0.08, topo: hc, rotulos: [s.motor ? 'subir a porta (motor)' : 'abrir (enrolar) a porta', s.motor ? 'descer a porta (motor)' : 'baixar a porta'] }, extra);
    /* guias em U */
    [-1, 1].forEach((k) => { const x = k * (W / 2 - 0.025); P.caixa(0.05, hc, 0.012, x, hc / 2, zc - 0.03, guia); P.caixa(0.05, hc, 0.012, x, hc / 2, zc + 0.03, guia); P.caixa(0.012, hc, 0.07, x + k * 0.019, hc / 2, zc, guia); });
    /* cortina: trechos de 3 lâminas que sobem e entram na caixa */
    const hs = PASSO * 3, n = Math.ceil((hc - 0.08) / hs), mat = texLamina(K, s.transv);
    for (let i = 0; i < n; i++) {
      const y = 0.08 + i * hs;
      P.sub(0, y, zc, { movel: mv({}) }, (Q) => { Q.caixa(vao + 0.04, hs, 0.012, 0, hs / 2, 0, mat, s.cor && !s.transv ? { tinta: true } : {}); });
    }
    /* soleira (perfil de base): sobe até logo abaixo da caixa */
    P.sub(0, 0, zc, { movel: { chave: 'porta', tipo: 'gaveta', curso: [0, hc - 0.085, 0], dur, rotulos: mv({}).rotulos } }, (Q) => {
      Q.caixa(vao + 0.04, 0.08, 0.028, 0, 0.04, 0, galv);
      Q.caixa(vao + 0.04, 0.008, 0.04, 0, 0.004, 0, K.borracha(0x111111));
      if (!s.motor) [-1, 1].forEach((k) => { Q.tubo([[k * vao * 0.25 - 0.06, 0.05, 0.016], [k * vao * 0.25 - 0.05, 0.05, 0.04], [k * vao * 0.25 + 0.05, 0.05, 0.04], [k * vao * 0.25 + 0.06, 0.05, 0.016]], 0.006, K.metal(0x55595d, 0.35)); });   /* puxadores */
      Q.cil(0.012, 0.012, 0.012, 0, 0.045, 0.018, K.metal(0xc8a24a, 0.3), { rx: Math.PI / 2, seg: 14 });   /* fechadura central */
      Q.caixa(0.003, 0.009, 0.002, 0, 0.045, 0.025, esc);
    });
    /* caixa do rolo (bandô) + tampa de inspeção; motor de um lado */
    P.caixa(W, cx, D, 0, hc + cx / 2, 0, pint, s.cor ? { tinta: true } : {});
    P.caixa(W - 0.04, 0.004, 0.004, 0, hc + cx * 0.5, D / 2 + 0.002, esc);
    if (s.motor) {
      P.cil(0.075, 0.075, 0.32, W / 2 - 0.16, hc + cx / 2, -0.02, K.pintado(0x3b4652), { rz: Math.PI / 2, seg: 18 });
      P.caixa(0.07, 0.12, 0.05, W / 2 + 0.05, 1.45, zc - 0.07, K.plastico(0xf3f3f0, 0.4), { r: 0.006 });   /* botoeira */
      [[0x22c55e, 1.48], [0xef4444, 1.42]].forEach(([cor, y]) => P.cil(0.012, 0.012, 0.01, W / 2 + 0.05, y, zc - 0.04, K.plastico(cor, 0.35), { rx: Math.PI / 2, seg: 12 }));
    }
  }
  CC.reg('porta-enrolar', { rotulo: 'Porta de aço de enrolar (loja)', icone: '🏪', cat: 'casa', modelos: {
    raiada_3x3: { rotulo: 'Porta de enrolar 3,0 × 3,0 m de vão — lâmina meia-cana cega, galvanizada, manual com mola', info: 'E sobe/desce a cortina (entra na caixa do rolo)', w: 3.1, d: 0.45, h: 3.45, build: (P, c) => portaEnrolar(P, c, {}) },
    automatica_4x3: { rotulo: 'Porta de enrolar automatizada 4,0 × 3,0 m — motor no eixo e botoeira (~0,4 m/s)', info: 'E sobe/desce (devagar, com motor)', w: 4.1, d: 0.5, h: 3.5, build: (P, c) => portaEnrolar(P, c, { motor: true, cx: 0.5 }) },
    transvision_3x3: { rotulo: 'Porta de enrolar transvision 3,0 × 3,0 m — lâmina microperfurada (vitrine visível)', info: 'E sobe/desce', w: 3.1, d: 0.45, h: 3.45, build: (P, c) => portaEnrolar(P, c, { transv: true }) },
    pintada_2x2_5: { rotulo: 'Porta de enrolar 2,0 × 2,5 m pintada (grafite), manual', info: 'E sobe/desce', w: 2.1, d: 0.4, h: 2.9, build: (P, c) => portaEnrolar(P, c, { cor: 0x3b3f45, cx: 0.4 }) },
  } });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('porta-enrolar', 'cidade');

  /* ─────────────── lombada ─────────────── */
  const LOMB = {
    tipoA: { L: 3.7, h: 0.08, vmax: 30, rot: 'Tipo A' },
    tipoB: { L: 1.5, h: 0.08, vmax: 20, rot: 'Tipo B' },
    borracha: { L: 0.35, h: 0.05, vmax: 20, rot: 'borracha', topo: 0.12 },
  };
  /** altura do perfil (m) a uma distância z do eixo da lombada (comprimento L): arco suave (seno²) — zero nas bordas, h no meio */
  function perfil(m, z) { const q = LOMB[m] || LOMB.tipoA; const u = Math.abs(z) / (q.L / 2); if (u >= 1) return 0; if (q.topo) { const a = q.topo / q.L; const t = Math.max(0, (u - a * 2) / (1 - a * 2)); return q.h * (1 - t); } return q.h * Math.pow(Math.cos(u * Math.PI / 2), 2); }
  function lombada(P, c, m) {
    const { K, T, W } = c, q = LOMB[m], asf = K.textura('lombada-' + m, (g, w, h) => {
      g.fillStyle = '#3a3a3c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 40 + Math.random() * 40 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 2) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = '#f2c200'; g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); for (let x = -w; x < w; x += w / 2) g.fillRect(x, -h, w / 4, h * 2); g.restore();   /* faixas amarelas inclinadas a 45° */
    }, 256, 256);
    if (m === 'borracha') {
      const mod = 0.5, n = Math.max(1, Math.round(W / mod)), am = K.plastico(0xf2c200, 0.7), pr = K.plastico(0x1a1a1a, 0.8);
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + mod / 2 + i * (W / n), sh = new T.Shape(); sh.moveTo(-q.L / 2, 0); sh.lineTo(-q.topo / 2, q.h); sh.lineTo(q.topo / 2, q.h); sh.lineTo(q.L / 2, 0); sh.lineTo(-q.L / 2, 0);
        P.extrudar(sh, W / n - 0.004, x, 0, 0, i % 2 ? pr : am, { ry: Math.PI / 2 });
        [-1, 1].forEach((k) => P.cil(0.012, 0.012, 0.004, x + k * 0.12, q.h + 0.001, 0, K.metal(0x9ca3af, 0.4), { seg: 10 }));   /* parafusos */
      }
      return;
    }
    const sh = new T.Shape(), N = 24; sh.moveTo(-q.L / 2, 0);
    for (let i = 1; i < N; i++) { const z = -q.L / 2 + q.L * i / N; sh.lineTo(z, perfil(m, z)); }
    sh.lineTo(q.L / 2, 0); sh.lineTo(-q.L / 2, 0);
    P.extrudar(sh, W, 0, 0, 0, asf, { ry: Math.PI / 2, curva: 4 });
  }
  CC.reg('lombada', { rotulo: 'Lombada (quebra-molas)', icone: '〰️', cat: 'casa', modelos: {
    tipoA: { rotulo: 'Lombada Tipo A — 3,70 m × 8 cm (vias até 30 km/h), largura da pista', info: 'O personagem e os carros sobem o perfil de verdade', w: 7.0, d: 3.7, h: 0.08, build: (P, c) => lombada(P, c, 'tipoA') },
    tipoB: { rotulo: 'Lombada Tipo B — 1,50 m × 8 cm (vias locais, até 20 km/h)', info: 'Mais curta e mais "seca"', w: 7.0, d: 1.5, h: 0.08, build: (P, c) => lombada(P, c, 'tipoB') },
    borracha: { rotulo: 'Redutor de velocidade de borracha — módulos 50 × 35 × 5 cm amarelo/preto', info: 'Estacionamentos e condomínios', w: 3.0, d: 0.35, h: 0.05, build: (P, c) => lombada(P, c, 'borracha') },
  } });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('lombada', 'cidade');

  /* altura de verdade: o topo da lombada no ponto é o PERFIL (não a caixa de 8 cm) — vale para o personagem e para a suspensão dos carros */
  function instalarPerfil() {
    const M = window.Mapping; if (!M || typeof M.objectTopHeightAt !== 'function') return false; if (M._perfilLombada) return true; M._perfilLombada = true;
    const ot0 = M.objectTopHeightAt;
    M.objectTopHeightAt = function (o, x, y) {
      const r = ot0.apply(this, arguments);
      if (!o || o.tipo !== 'lombada' || !Number.isFinite(r)) return r;
      try {
        const m = (OD.modeloDe && OD.modeloDe(o)) || 'tipoA', q = LOMB[m] || LOMB.tipoA, a = o.angulo || 0, dx = x - o.x, dz = y - o.y, lz = -dx * Math.sin(a) + dz * Math.cos(a);
        const D = +o.profundidade || q.L, hObj = +o.altura || q.h, esc = D / q.L, base = r - hObj;
        return base + perfil(m, lz / esc) * (hObj / q.h);
      } catch (e) { return r; }
    };
    return true;
  }
  if (!instalarPerfil()) document.addEventListener('DOMContentLoaded', instalarPerfil);

  /* carro dirigido passando rápido: aviso de pancada (uma vez por passagem) */
  const PASS = new Map();
  function quadroLombada(dt, view) {
    const car = view && view._carroControlado; if (!car || !view._map) return;
    const v = Math.abs(car._vx || car._velocidade || 0) * 3.6; const M = window.Mapping;
    (view._map.objects || []).forEach((o) => {
      if (o.tipo !== 'lombada' || Math.hypot(o.x - car.x, o.y - car.y) > 8) return;
      const dentro = M && M.pointInObjectFootprint ? M.pointInObjectFootprint(o, car.x, car.y) : false, ant = PASS.get(o.id);
      if (dentro && !ant) { const q = LOMB[(OD.modeloDe && OD.modeloDe(o)) || 'tipoA'] || LOMB.tipoA; if (v > q.vmax + 5) toast('💥 Lombada a ' + Math.round(v) + ' km/h (máx. ' + q.vmax + ' km/h) — pancada na suspensão!', 2200); }
      PASS.set(o.id, dentro);
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroLombada); else document.addEventListener('DOMContentLoaded', () => { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroLombada); });

  /* ─────────────── documentação ─────────────── */
  const DOCS = {
    'porta-enrolar': { r: 'Porta de aço de enrolar de loja (lâmina meia-cana cega, transvision ou pintada; manual com mola ou automatizada).', u: 'Aponte para a cortina (ou para a soleira, aberta) e aperte E: a cortina sobe e entra na caixa do rolo; E de novo desce. A automatizada é mais lenta (motor ~0,4 m/s) e tem botoeira na guia. Coloque-a no vão da fachada (a largura inclui as guias; a altura inclui a caixa).', m: 'Vão 3,0 × 3,0 m (objeto 3,10 × 3,45 × 0,45 m); automatizada 4,0 × 3,0 m; 2,0 × 2,5 m pintada. Lâmina com passo de 75 mm, chapa 24 (0,65 mm) galvanizada.', faz: 'Cortina que enrola trecho a trecho (some dentro da caixa), soleira com borracha, puxadores e fechadura, guias em U, motor e botoeira na automatizada; transvision com microfuros (dá para ver através).' },
    'monitor-crt': { r: 'Monitor de computador antigo de tubo (CRT) 15" ou 17", bege, grafite ou cinza claro (17" de tela plana).', u: 'Modelo refeito a partir de fotos de referência: moldura funda com a tela num rebaixo, casca de trás com a "corcunda" (topo que desce numa curva), laterais com as duas faixas de furos de ventilação, fendas no topo, traseira com a marca em relevo e o bloco dos conectores (entrada de energia IEC C14, cabo de vídeo embutido, etiqueta), base giratória redonda e os cabos deitados na mesa. E liga/desliga. Funcional: mostra a tela do PC ligado pelo VGA (o mais próximo, a até 2,5 m, ou o escolhido em "Entrada VGA"); sem PC, "SEM SINAL" ou o conteúdo fixo (modo texto, editor azul, área de trabalho — sistemas fictícios). Botões pequenos: brilho − / + e DEGAUSS (a imagem ondula e estala). E na tampa de trás tira a tampa e mostra o interior (tubo com funil e pescoço, canhão com o filamento aceso, jugo, anodo com o fio vermelho, flyback, placa); E na tampa deitada recoloca.', m: '15": 36 × 37 × 39 cm (~12 kg); 17": 41 × 41 × 43 cm (~16 kg).', faz: 'Vidro da tela abaulado, traseira em tronco de pirâmide (o tubo), respiros, base giratória, botão e LED verde ligado; tela com linhas de varredura.' },
    'tv-crt': { r: 'Televisão antiga de tubo (CRT) 14", 20" (grafite, prata ou madeira) e 29" de tela plana.', u: 'E liga/desliga. Funcional: canais 2, 4, 7 e 11 (emissoras fictícias, frequência em MHz) com VOL −/+ e CH ▼/▲ (E nos botões, mostrador na tela); a imagem e o chiado dependem do sinal — antena interna (E nas hastes abre/fecha; aberta pega melhor), externa (precisa de uma "Antena externa de TV" a até 40 m: imagem limpa) ou nenhuma (só chuvisco e chiado). Perto de uma Emissora de TV o sinal melhora. O chiado (ruído branco) sai pelo som conforme o volume e a distância. E na tampa de trás mostra o interior (tubo, jugo, flyback, placa, sintonizador, alto-falante).', m: '14": 37 × 34 × 36 cm; 20": 49 × 44 × 46 cm; 29": 77 × 60 × 52 cm (~45 kg).', faz: 'Tela abaulada com varredura, alto-falante (embaixo ou nas laterais no 29"), botões, LED, antena em V ("orelha de coelho"); chuvisco animado.' },
    lombada: { r: 'Lombada / quebra-molas (ondulação transversal) Tipo A ou B da Res. CONTRAN 600/2016, ou redutor modular de borracha.', u: 'Coloque atravessada na pista e ajuste a largura à da via (a profundidade é o comprimento da lombada). O personagem sobe e desce o perfil; os carros passam com a suspensão por roda; dirigindo acima do limite, aviso de pancada.', m: 'Tipo A: 3,70 m × 8 cm (até 30 km/h); Tipo B: 1,50 m × 8 cm (até 20 km/h); borracha: módulos 50 × 35 × 5 cm.', faz: 'Perfil arredondado de asfalto com faixas amarelas a 45°; módulos amarelos/pretos parafusados na de borracha; altura real na física.' },
  };
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false; Object.keys(DOCS).forEach((k) => { D_[k] = Object.assign({}, D_[k] || {}, DOCS[k]); }); return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 600)); }

  window.ObjPortaCrtLombada = { perfil, LOMB, telaCurva, tronco, CONTEUDO };
})();
