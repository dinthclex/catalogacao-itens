/* =====================================================================================================================
 * js/objetos/od-cinematografo.js — [314ª rodada, 31/10/2026] CINEMATÓGRAFO FUNCIONAL, ROLOS DE FILME, ROLOS FEITOS PELO DIRETOR E MODO ESTUDO
 *
 * Pedido verbatim: "Cinematógrafo (faça uma pesquisa mais detalhada sobre este item, os rolos fitas, deve ter detalhes, perfurações quadros,
 * lâmpada, funcionalidade de verdade, pode ligar e desligar o projetos Cinematógrafo, projetar de verdade em uma tela ou parede, poder trocar os
 * rolos de filmes. A funcionalidade de 'Diretor' do 'Ver em 3D' (acessível pelo botão lateral direito '+', no botão vertical 'Ferramentas') deve
 * poder produzir novos rolos utilizáveis no cenário como novos objetos. Faça uma pesquisa com o primeiro víedo produzido e sobre os irmãos
 * Lumière. Explicação textual e na apresentação sobre um filme com vários metros durando apenas alguns segundos);" — e: "Para o objeto rádio e
 * para o objeto cinematógrafo, deve ter o mesmo processo de pesquisa, documentação e apresentação detalhada com componentes, peças encaixes,
 * funcionalmente."
 *
 * TIPOS (pesquisa em assets/pesquisas/cinematografo-lumiere-xadrez-radio-grua-veiculos.md):
 *  • 'cinematografo' — Cinématographe Lumière (1895: caixa de madeira com manivela, garra que puxa o filme quadro a quadro, obturador; para
 *    projetar, posto diante de uma lanterna com lâmpada e condensador; o filme descia do carretel de cima para um saco de pano, sem bobina de
 *    recolhimento), a câmera Lumière no tripé e um projetor de 35 mm de duas bobinas (anos 1930).
 *  • 'rolo-filme' — rolos de 35 mm: os de 17 m da Lumière (uma perfuração redonda de cada lado por quadro, ~50 s a 16 quadros/s), bobina de
 *    300 m (4 perfurações por quadro, ~11 min a 24 q/s) e os rolos FEITOS PELO DIRETOR (obj.rolo.quadros = imagens JPEG pequenas).
 * FUNCIONAL: E liga/desliga (lâmpada + manivela); o feixe sai da lente e o filme aparece DE VERDADE na parede/tela/objeto à frente (plano com a
 *  imagem no ponto onde o raio da lente bate; largura = distância × razão de projeção), com cintilação do obturador, poeira e riscos; o cone de
 *  luz é visível. TROCAR O ROLO: E no carretel tira o rolo para a mão; com um rolo na mão, mire o cinematógrafo e E para carregar (o antigo
 *  vem para a mão). DIRETOR: botão "🎞️ Rolo" na barra do 🎬 Diretor renderiza o filme (até 12 s, 16 q/s) e põe o rolo novo na mão.
 *  🔬 Modo estudo (📖 Documentação e apresentação › 🔬 Por dentro): lâmpada, condensador, janela, garra intermitente, obturador, lente e a tela,
 *  em câmera lenta, com o contador de metros × quadros × segundos e roteiro guiado com voz.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2800 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PASSO_LUMIERE = 0.019, PASSO_4P = 0.019;   /* altura de um quadro no filme de 35 mm (passo de 19 mm: 4 perfurações de 4,75 mm; Lumière: 1 redonda) */

  /* ═════════ FILMES DE FÁBRICA (desenhados por código, em homenagem aos primeiros filmes — cenas genéricas, sem imagens de terceiros) ═════════ */
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };
  function pessoa(g, x, y, s, fase, cor) {
    g.fillStyle = cor || '#2a2018'; g.beginPath(); g.arc(x, y - s * 0.9, s * 0.12, 0, TAU); g.fill();
    g.fillRect(x - s * 0.13, y - s * 0.78, s * 0.26, s * 0.45);
    g.beginPath(); g.moveTo(x - s * 0.2, y - s * 0.33); g.lineTo(x + s * 0.2, y - s * 0.33); g.lineTo(x + s * 0.25, y - s * 0.05); g.lineTo(x - s * 0.25, y - s * 0.05); g.fill();   /* saia/casaco */
    const p = Math.sin(fase) * s * 0.12; g.fillRect(x - s * 0.08 + p, y - s * 0.08, s * 0.06, s * 0.1); g.fillRect(x + s * 0.02 - p, y - s * 0.08, s * 0.06, s * 0.1);
  }
  const FILMES = {
    saida: { nome: 'A saída da fábrica (1895)', desenhar(g, w, h, t) {
      g.fillStyle = '#b9ad98'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f8572'; g.fillRect(0, 0, w, h * 0.72);   /* muro e calçada */
      for (let i = 0; i < 6; i++) { g.fillStyle = '#6f6656'; g.fillRect(i * w / 6 + 6, h * 0.08, w / 6 - 12, h * 0.16); }   /* janelas */
      g.fillStyle = '#2e2a24'; g.fillRect(w * 0.3, h * 0.28, w * 0.4, h * 0.44);   /* portão aberto */
      g.fillStyle = '#5b5345'; g.fillRect(w * 0.2, h * 0.28, w * 0.1, h * 0.44); g.fillRect(w * 0.7, h * 0.28, w * 0.1, h * 0.44);   /* folhas do portão */
      for (let i = 0; i < 26; i++) {   /* operárias e operários saindo e virando para os lados */
        const t0 = rnd(i, 1) * 40, u = t - t0; if (u < 0 || u > 9) continue;
        const lado = rnd(i, 2) < 0.5 ? -1 : 1, sai = Math.min(1, u / 2.5), x = w * (0.4 + rnd(i, 3) * 0.2) + lado * Math.max(0, u - 2.5) * w * 0.12, y = h * (0.66 + sai * 0.26);
        pessoa(g, x, y, h * (0.28 + sai * 0.16), u * 7 + i, rnd(i, 4) < 0.6 ? '#2a2018' : '#4a4036');
      }
      if (t > 30 && t < 40) { const x = w * 0.5 + (t - 30) * w * 0.12; g.strokeStyle = '#1f1a14'; g.lineWidth = 2; g.beginPath(); g.arc(x - 12, h * 0.9, 9, 0, TAU); g.arc(x + 12, h * 0.9, 9, 0, TAU); g.stroke(); pessoa(g, x, h * 0.84, h * 0.3, 0, '#1f1a14'); }   /* ciclista */
    } },
    trem: { nome: 'A chegada do trem (1896)', desenhar(g, w, h, t) {
      g.fillStyle = '#c9c0ad'; g.fillRect(0, 0, w, h); g.fillStyle = '#9b927f'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.45, h * 0.35); g.lineTo(w * 0.55, h * 0.35); g.lineTo(w * 0.35, h); g.fill();   /* plataforma */
      g.strokeStyle = '#555'; g.lineWidth = 1; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(w * (0.62 + k * 0.25), h); g.lineTo(w * 0.6, h * 0.35); g.stroke(); }
      const k = Math.min(1, Math.max(0, (t - 3) / 18)), e = 0.06 + k * k * 1.1, cx = w * (0.62 + k * 0.1), cy = h * 0.4 + k * h * 0.3;   /* trem chegando em diagonal */
      g.fillStyle = '#2a241d'; g.fillRect(cx - w * 0.08 * e, cy - h * 0.25 * e, w * 0.16 * e, h * 0.32 * e); g.fillRect(cx - w * 0.03 * e, cy - h * 0.42 * e, w * 0.05 * e, h * 0.18 * e);
      g.fillStyle = 'rgba(240,235,225,.55)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(cx + Math.sin(t * 2 + i) * 6 * e, cy - h * (0.45 + i * 0.07) * e, (8 + i * 4) * e, 0, TAU); g.fill(); }   /* fumaça */
      for (let i = 0; i < 9; i++) pessoa(g, w * (0.1 + rnd(i, 5) * 0.35) + Math.sin(t * 0.5 + i) * 6, h * (0.75 + rnd(i, 6) * 0.2), h * 0.4, t * 3 + i, '#2a2018');
    } },
    regador: { nome: 'O regador regado (1895)', desenhar(g, w, h, t) {
      g.fillStyle = '#a9a28f'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d7868'; g.fillRect(0, h * 0.6, w, h * 0.4);
      for (let i = 0; i < 8; i++) { g.fillStyle = '#5e5a4c'; g.beginPath(); g.arc(i * w / 7, h * 0.45, h * 0.18, 0, TAU); g.fill(); }   /* arbustos */
      const pis = t > 8 && t < 14, molha = t > 14 && t < 22;
      pessoa(g, w * 0.3, h * 0.9, h * 0.55, 0, '#2a2018');
      g.strokeStyle = '#1e1a15'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.3, h * 0.6); g.quadraticCurveTo(w * 0.5, h * 0.98, w * 0.7, h * 0.85); g.stroke();   /* mangueira */
      if (!pis && !molha) { g.strokeStyle = 'rgba(235,235,230,.7)'; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(w * 0.33, h * 0.6); g.lineTo(w * (0.45 + i * 0.02), h * (0.5 + rnd(i + Math.floor(t * 8), 7) * 0.1)); g.stroke(); } }
      if (molha) { g.strokeStyle = 'rgba(235,235,230,.8)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(w * 0.31, h * 0.55); g.lineTo(w * (0.28 + rnd(i, 8) * 0.06), h * (0.3 + rnd(i + Math.floor(t * 8), 9) * 0.1)); g.stroke(); } }
      pessoa(g, w * (pis ? 0.55 : molha ? 0.62 + (t - 14) * 0.03 : 0.85), h * 0.92, h * 0.38, t * 6, '#3a3026');
    } },
    mar: { nome: 'O mar (bobina de 35 mm)', desenhar(g, w, h, t) {
      g.fillStyle = '#cfc8b8'; g.fillRect(0, 0, w, h * 0.45); g.fillStyle = '#6b6658'; g.fillRect(0, h * 0.45, w, h * 0.55);
      for (let y = 0; y < 9; y++) { g.strokeStyle = 'rgba(240,236,226,' + (0.25 + y * 0.07) + ')'; g.lineWidth = 1 + y * 0.5; g.beginPath(); for (let x = 0; x <= w; x += 8) { const yy = h * (0.48 + y * 0.06) + Math.sin(x * 0.04 + t * (1.5 + y * 0.2) + y) * (2 + y); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
      g.fillStyle = '#3d382f'; const bx = (t * 6) % (w + 80) - 40; g.beginPath(); g.moveTo(bx - 25, h * 0.52); g.lineTo(bx + 25, h * 0.52); g.lineTo(bx + 15, h * 0.58); g.lineTo(bx - 15, h * 0.58); g.fill(); g.fillRect(bx - 1, h * 0.36, 2, h * 0.16);
    } },
  };
  /** contagem de abertura (pontas de filme dos rolos de 35 mm) */
  function contagem(g, w, h, t) { const n = Math.max(1, 8 - Math.floor(t)); g.fillStyle = '#d6d0c2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a352c'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, h * 0.38, 0, TAU); g.stroke(); g.fillStyle = 'rgba(58,53,44,.35)'; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, h * 0.38, -Math.PI / 2, -Math.PI / 2 + (t % 1) * TAU); g.fill(); g.fillStyle = '#2a261f'; g.font = 'bold ' + Math.round(h * 0.45) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2); }

  /* ═════════ ROLOS ═════════ */
  const ROLOS = {
    lumiere_saida: { filme: 'saida', metros: 17, fps: 16, perf: 'lumiere' },
    lumiere_trem: { filme: 'trem', metros: 17, fps: 16, perf: 'lumiere' },
    lumiere_regador: { filme: 'regador', metros: 17, fps: 16, perf: 'lumiere' },
    bobina_35mm: { filme: 'mar', metros: 300, fps: 24, perf: '4p', ponta: 8 },
  };
  const quadrosDo = (r) => (r && r.quadros && r.quadros.length) ? r.quadros.length : Math.round(((r && r.metros) || 17) / PASSO_LUMIERE);
  const duracaoDo = (r) => quadrosDo(r) / ((r && r.fps) || 16);
  const roloDe = (dados) => { if (!dados) return null; if (dados.rolo && (dados.rolo.filme || dados.rolo.quadros)) return dados.rolo; const b = ROLOS[dados.modelo]; return b ? Object.assign({ nome: (FILMES[b.filme] || {}).nome }, b) : null; };
  const nomeRolo = (r) => (r && (r.nome || (FILMES[r.filme] || {}).nome)) || 'rolo';
  const fmtT = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  /** textura da tira de filme (perfurações + quadros) */
  function texTira(K, tipo) {
    return K.textura('tira314_' + tipo, (g, w, h) => {
      g.fillStyle = '#2b1f12'; g.fillRect(0, 0, w, h); const nq = 4, qh = h / nq;
      for (let i = 0; i < nq; i++) {
        g.fillStyle = '#a89878'; g.fillRect(w * 0.16, i * qh + qh * 0.08, w * 0.68, qh * 0.84);
        g.fillStyle = '#5b4f3c'; g.fillRect(w * 0.3, i * qh + qh * 0.3, w * 0.4, qh * 0.4);
        g.fillStyle = '#efe7d6';
        if (tipo === 'lumiere') { [0.07, 0.93].forEach((x) => { g.beginPath(); g.arc(w * x, i * qh + qh / 2, w * 0.035, 0, TAU); g.fill(); }); }
        else for (let k = 0; k < 4; k++) [0.07, 0.93].forEach((x) => g.fillRect(w * x - w * 0.03, i * qh + (k + 0.3) * qh / 4, w * 0.06, qh / 4 * 0.45));
      }
    }, 64, 256, { transparent: false });
  }
  /** [316ª] ponta do rolo com os quadros de verdade do filme (6 quadros, a partir do 3º segundo) */
  function tiraReal(K, r, perf) {
    if (!r || (!r.filme && !(r.quadros && r.quadros.length))) return texTira(K, perf);
    if (r.quadros && r.quadros.length) return texTira(K, perf);   /* rolo do Diretor: imagens carregam depois — a fita no projetor mostra os quadros */
    return K.textura('tiraReal316_' + r.filme + '_' + perf, (g, w, h) => { const n = 6, qh = h / n, fps = r.fps || 16; for (let i = 0; i < n; i++) quadroNaFita(g, 0, i * qh, w, qh, r, Math.round((3 + (r.ponta || 0)) * fps) + (n - 1 - i) * 8, fps, perf); }, 64, 216, { transparent: false });
  }
  /** carretel/bobina com filme enrolado (eixo x) — R = raio do filme, Rf = raio dos flanges */
  function carretel(P, c, R, Rf, larg, s) {
    const { K, T } = c, metal = s.madeira ? K.madeira(0x7a4b26) : K.metal(0x9aa0a6, 0.35), filme = K.plastico(0x3a2a18, 0.35);
    const anel = (Re, Ri, L) => { const sh = new T.Shape(); sh.absarc(0, 0, Re, 0, TAU, false); const hh = new T.Path(); hh.absarc(0, 0, Ri, 0, TAU, true); sh.holes.push(hh); const g = new T.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 36 }); g.translate(0, 0, -L / 2); g.rotateY(Math.PI / 2); return g; };
    if (R > 0.012) { const m = P.add(anel(R, 0.011, larg * 0.95), filme, 0, 0, 0, { solta: true }); if (m) m.userData.filmeAnel316 = { Re: R, Ri: 0.011, papel: s.papel || 'alim' }; }   /* [316ª] o filme enrolado diminui/cresce enquanto projeta */
    P.cil(0.011, 0.011, larg, 0, 0, 0, s.madeira ? K.madeira(0x5a3418) : K.metal(0x6b7280, 0.4), { rz: Math.PI / 2, seg: 16 });   /* núcleo */
    [-1, 1].forEach((k) => {
      if (s.raios) { P.add(anel(Rf, Rf * 0.86, 0.0015), metal, k * (larg / 2 + 0.001), 0, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; P.caixa(0.0015, Rf * 0.75, 0.018, k * (larg / 2 + 0.001), Math.cos(a) * Rf * 0.46, Math.sin(a) * Rf * 0.46, metal, { rx: -a, semArred: true }); } P.cil(0.02, 0.02, 0.002, k * (larg / 2 + 0.001), 0, 0, metal, { rz: Math.PI / 2, seg: 18 }); }
      else P.cil(Rf, Rf, 0.0015, k * (larg / 2 + 0.001), 0, 0, metal, { rz: Math.PI / 2, seg: 32 });
    });
  }

  /* ═════════ MODELOS DO CINEMATÓGRAFO ═════════ */
  function cinemaLumiere(P, c, s) {
    const { K, obj } = c, lig = !!(obj && obj.ligado), mad = K.madeira(0x8a5a2b), lat = K.metal(0xc9a24a, 0.28), preto = K.plastico(0x111111, 0.6);
    const r = roloDe(obj && obj.rolo ? obj : null);
    const H0 = s.camera ? 1.05 : 0.0;   /* câmera no tripé */
    if (s.camera) { [0, 1, 2].forEach((i) => { const a = i / 3 * TAU + 0.3; P.tubo([[0, H0, 0], [Math.cos(a) * 0.38, 0.0, Math.sin(a) * 0.38]], 0.012, K.madeira(0x6b4423)); }); P.cil(0.08, 0.08, 0.03, 0, H0 - 0.015, 0, K.madeira(0x6b4423), { seg: 18 }); }
    /* caixa de madeira (~21 × 13 × 18 cm, ~5 kg) com tampa lateral e cantos de latão */
    P.caixa(0.13, 0.18, 0.21, 0, H0 + 0.09, 0, mad, { r: 0.004 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.012, 0.012, 0.212, a * 0.06, H0 + 0.09 + b * 0.085, 0, lat, { semArred: true }));
    P.caixa(0.002, 0.15, 0.17, 0.066, H0 + 0.09, 0, obj && obj.cineVisor316 === false ? K.madeira(0x7a4b26) : K.vidro(0xdbe7f0, 0.18), { semArred: true });   /* porta lateral — [316ª] de vidro (visor de estudo: dá para ver o filme correndo na janela) */
    /* objetiva de latão (frente = +z) */
    P.sub(0, H0 + 0.1, 0.105, { parte: 'lente' }, (Q) => { Q.cil(0.022, 0.022, 0.012, 0, 0, 0.006, lat, { rx: Math.PI / 2, seg: 20 }); Q.cil(0.017, 0.017, 0.05, 0, 0, 0.035, lat, { rx: Math.PI / 2, seg: 20 }); Q.cil(0.0145, 0.0145, 0.002, 0, 0, 0.061, lig ? K.emissor(0xfff1c4, 1.6) : K.vidro(0x9fb7c8), { rx: Math.PI / 2, seg: 20 }); });
    /* manivela (2 voltas por segundo = 16 quadros/s: 8 quadros por volta) */
    P.sub(0.072, H0 + 0.08, -0.02, { parte: 'manivela', gira: lig ? { eixo: 'x', vel: 2 * TAU } : null }, (Q) => { Q.cil(0.004, 0.004, 0.02, 0.01, 0, 0, lat, { rz: Math.PI / 2, seg: 8 }); Q.caixa(0.006, 0.07, 0.01, 0.022, 0.03, 0, lat); Q.cil(0.006, 0.006, 0.035, 0.04, 0.062, 0, K.madeira(0x3b2412), { rz: Math.PI / 2, seg: 10 }); });
    /* carretel de cima com o rolo (parte 'rolo': E tira; com um rolo na mão, E carrega) */
    P.cil(0.004, 0.004, 0.06, 0, H0 + 0.21, 0.05, lat, { seg: 8 });
    P.sub(0, H0 + 0.25, 0.05, { parte: 'rolo', gira: lig && r ? { eixo: 'x', vel: 1.4 } : null }, (Q) => carretel(Q, c, r ? 0.032 : 0.011, 0.045, 0.036, { madeira: true }));
    /* [316ª] o filme (fita com os quadros de verdade) é montado no 3D pelo FITA316 — ver mais abaixo */
    if (s.lanterna) {
      /* lanterna de projeção atrás: caixa de chapa com chaminé, lâmpada (arco/oxi-hídrica → aqui elétrica) e condensador */
      const ch = K.pintado(0x1f2937), lz = -0.27;
      P.caixa(0.22, 0.26, 0.24, 0, H0 + 0.13, lz, ch, { r: 0.006 }); P.cil(0.04, 0.05, 0.12, 0, H0 + 0.32, lz, ch, { seg: 14 }); P.caixa(0.1, 0.012, 0.1, 0, H0 + 0.385, lz, ch);
      P.cil(0.055, 0.055, 0.04, 0, H0 + 0.1, lz + 0.13, lat, { rx: Math.PI / 2, seg: 24 });   /* condensador */
      P.cil(0.05, 0.05, 0.004, 0, H0 + 0.1, lz + 0.152, K.vidro(0xd7e5ee), { rx: Math.PI / 2, seg: 24 });
      P.esfera(0.035, 0, H0 + 0.1, lz, lig ? K.emissor(0xffe6a8, 3) : K.vidro(0xeeeeee, 0.5));   /* lâmpada (visível pela janelinha) */
      P.caixa(0.05, 0.035, 0.002, 0.111, H0 + 0.12, lz, lig ? K.emissor(0xffb347, 1.2) : K.vidro(0x7c2d12, 0.6), { ry: Math.PI / 2, semArred: true });   /* janelinha de vidro vermelho */
      P.caixa(0.5, 0.02, 0.62, 0, -0.01, -0.12, mad, { semArred: true });   /* prancha */
      P.sub(0, 0, 0.16, { parte: 'saco' }, (Q) => { Q.caixa(0.14, 0.004, 0.14, 0, 0.002, 0, K.tecido(0xd6cfc0)); });   /* saco onde o filme cai */
    }
    P.caixa(0.11, 0.004, 0.17, 0, H0 + 0.001, 0, preto, { semArred: true });
  }
  function projetor35(P, c) {
    const { K, obj } = c, lig = !!(obj && obj.ligado), ferro = K.pintado(0x334155), cromo = K.cromo(), r = roloDe(obj && obj.rolo ? obj : null);
    /* pedestal */
    P.cil(0.05, 0.07, 0.95, 0, 0.475, 0, ferro, { seg: 16 }); P.caixa(0.5, 0.04, 0.5, 0, 0.02, 0, ferro, { r: 0.01 });
    /* corpo com o mecanismo (cruz de malta) e a janela */
    /* [316ª] corpo oco (topo, base, frente e fundo) — os lados são o visor de vidro: o filme passa por dentro, na frente da lâmpada */
    P.caixa(0.22, 0.02, 0.3, 0, 1.26, 0, ferro, { r: 0.004 }); P.caixa(0.22, 0.02, 0.3, 0, 0.96, 0, ferro, { r: 0.004 }); P.caixa(0.22, 0.32, 0.02, 0, 1.11, 0.14, ferro, { r: 0.004 }); P.caixa(0.22, 0.32, 0.02, 0, 1.11, -0.14, ferro, { r: 0.004 });
    P.cil(0.03, 0.03, 0.02, 0, 1.13, -0.14, K.vidro(0xfff3c4, 0.4), { rx: Math.PI / 2, seg: 18 });   /* passagem da luz da lâmpada para a janela */
    P.caixa(0.05, 0.06, 0.01, 0, 1.13, 0.095, K.metal(0x1f2937, 0.4), { semArred: true });   /* placa da janela (o quadro fica parado aqui) */
    P.sub(-0.06, 1.05, 0.04, { parte: 'cruz316', gira: lig && r ? { eixo: 'x', vel: (+(obj && obj.cineFps) || 24) / 4 * TAU / 6 } : null }, (Q) => { for (let i = 0; i < 4; i++) Q.caixa(0.012, 0.05, 0.012, 0, 0, 0, K.metal(0x9ca3af, 0.3), { rx: i * Math.PI / 4, semArred: true }); });   /* cruz de malta (gira aos trancos) */
    P.caixa(0.002, 0.24, 0.22, 0.111, 1.11, 0, obj && obj.cineVisor316 === false ? K.pintado(0x475569) : K.vidro(0xdbe7f0, 0.18), { semArred: true });   /* [316ª] tampa do mecanismo de vidro (visor) */
    P.caixa(0.002, 0.24, 0.22, -0.111, 1.11, 0, obj && obj.cineVisor316 === false ? K.pintado(0x475569) : K.vidro(0xdbe7f0, 0.18), { semArred: true });
    /* casa da lâmpada atrás */
    P.caixa(0.24, 0.3, 0.3, 0, 1.12, -0.3, ferro, { r: 0.02 }); P.cil(0.05, 0.05, 0.16, 0, 1.34, -0.3, ferro, { seg: 14 });
    P.esfera(0.04, 0.12, 1.12, -0.3, lig ? K.emissor(0xfff1c4, 2) : K.vidro(0xd1d5db, 0.5));
    /* objetiva */
    P.sub(0, 1.13, 0.15, { parte: 'lente' }, (Q) => { Q.cil(0.032, 0.032, 0.14, 0, 0, 0.07, K.plastico(0x111111, 0.5), { rx: Math.PI / 2, seg: 20 }); Q.cil(0.026, 0.026, 0.002, 0, 0, 0.141, lig ? K.emissor(0xfff1c4, 1.6) : K.vidro(0x9fb7c8), { rx: Math.PI / 2, seg: 20 }); });
    /* braços e bobinas (de cima: alimentação; de baixo/trás: recolhimento) */
    P.caixa(0.02, 0.32, 0.02, 0.0, 1.42, 0.06, cromo); P.caixa(0.02, 0.22, 0.02, 0.0, 0.88, -0.05, cromo);
    P.sub(0, 1.6, 0.06, { parte: 'rolo', gira: lig && r ? { eixo: 'x', vel: 0.9 } : null }, (Q) => carretel(Q, c, r ? 0.12 : 0.03, 0.15, 0.04, { raios: true }));
    P.sub(0, 0.78, -0.05, { parte: 'recolhe', gira: lig && r ? { eixo: 'x', vel: 0.9 } : null }, (Q) => carretel(Q, c, r ? 0.12 : 0.03, 0.15, 0.04, { raios: true, papel: 'rec' }));
    /* [316ª] a fita entre as bobinas, a janela e a lâmpada é montada no 3D (FITA316) */
    P.sub(0.13, 1.0, 0.05, { parte: 'ligar' }, (Q) => { Q.caixa(0.02, 0.04, 0.03, 0, 0, 0, K.plastico(0x111111, 0.5)); Q.caixa(0.008, 0.02, 0.01, 0.012, 0, 0, lig ? K.emissor(0x22c55e) : K.plastico(0xb91c1c, 0.4)); });
  }
  CC.reg('cinematografo', { rotulo: 'Cinematógrafo (Lumière 1895 com lanterna, câmera no tripé, projetor de 35 mm)', icone: '🎞️', cat: 'eletronica', ligarSemParte: true,
    modelos: {
      lumiere_projetor: { rotulo: 'Cinématographe Lumière (1895) projetando — caixa de madeira + lanterna com lâmpada e condensador', info: 'E liga/desliga e projeta na parede/tela à frente. E no carretel de cima tira o rolo; com um rolo na mão, E carrega.', w: 0.5, d: 0.66, h: 0.4, build: (P, c) => cinemaLumiere(P, c, { lanterna: true }) },
      lumiere_camera: { rotulo: 'Cinématographe Lumière como câmera, no tripé (filmagem)', w: 0.8, d: 0.8, h: 1.35, build: (P, c) => cinemaLumiere(P, c, { camera: true }) },
      projetor_35mm: { rotulo: 'Projetor de cinema 35 mm de duas bobinas (300 m), no pedestal', w: 0.5, d: 0.75, h: 1.75, build: (P, c) => projetor35(P, c) },
    },
    painelExtra: (obj) => {
      const r = roloDe(obj && obj.rolo ? obj : null), fps = +obj.cineFps || (r && r.fps) || 16;
      return '<div class="map-panel-section"><div class="map-panel-section-title">🎞️ Projeção</div>'
        + '<div style="font-size:12px;margin-bottom:4px">' + (r ? 'Rolo: <b>' + esc(nomeRolo(r)) + '</b> — ' + (r.metros ? (+r.metros).toFixed(1).replace('.', ',') + ' m, ' : '') + quadrosDo(r) + ' quadros = ' + fmtT(duracaoDo(Object.assign({}, r, { fps }))) + ' a ' + fps + ' q/s' : 'Sem rolo.') + '</div>'
        + '<label class="map-panel-field"><span>Carregar rolo</span><select id="cin-rolo"><option value="">—</option>' + Object.keys(ROLOS).map((k) => '<option value="' + k + '">' + esc(FILMES[ROLOS[k].filme].nome) + ' (' + ROLOS[k].metros + ' m)</option>').join('') + '<option value="_tirar">(tirar o rolo)</option></select></label>'
        + '<label class="map-panel-field"><span>Quadros/s (manivela)</span><select id="cin-fps">' + [12, 14, 16, 18, 20, 24].map((v) => '<option' + (v === fps ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field"><span>Razão de projeção</span><input type="number" id="cin-razao" min="0.8" max="6" step="0.1" value="' + (+obj.cineRazao || 2) + '"></label>'
        + '<div style="font-size:11px;opacity:.75">Largura da imagem = distância até a parede ÷ razão. No 3D: E liga/desliga; E no carretel tira o rolo.</div>'
        + '<button type="button" class="btn secondary sm" id="cin-estudo" style="margin-top:6px">🔬 Como funciona (modo estudo)</button></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const s = panel.querySelector('#cin-rolo'); if (s) s.addEventListener('change', () => { if (s.value === '_tirar') salvar({ rolo: null }); else if (s.value) { const b = ROLOS[s.value]; salvar({ rolo: Object.assign({ nome: FILMES[b.filme].nome }, b) }); } });
      const f = panel.querySelector('#cin-fps'); if (f) f.addEventListener('change', () => salvar({ cineFps: +f.value }));
      const rz = panel.querySelector('#cin-razao'); if (rz) rz.addEventListener('change', () => salvar({ cineRazao: Math.max(0.8, Math.min(6, +rz.value || 2)) }));
      const e = panel.querySelector('#cin-estudo'); if (e) e.addEventListener('click', () => estudo({ obj }));
    },
  });
  CC.ligavel('cinematografo', ['ligar e projetar (girar a manivela)', 'parar a projeção']);

  /* ═════════ ROLOS DE FILME (itens de mão) ═════════ */
  function rolo(P, c, s) {
    const { K } = c, r = s.dados || roloDe(c.obj) || {}, grande = s.grande;
    P.sub(0, s.Rf, 0, {}, (Q) => carretel(Q, c, s.R, s.Rf, 0.036, { madeira: !grande, raios: grande }));
    P.caixa(0.036, 0.0015, 0.12, 0, 0.0008, s.Rf + 0.05, tiraReal(K, r, grande ? '4p' : 'lumiere'), { semArred: true });   /* ponta solta do filme — [316ª] com os quadros do próprio filme */
    if (s.lata) { P.cil(s.Rf + 0.01, s.Rf + 0.01, 0.045, 0, 0.0225, -s.Rf * 2.3, K.metal(0x9ca3af, 0.35), { seg: 36 }); P.cil(s.Rf + 0.012, s.Rf + 0.012, 0.004, 0, 0.047, -s.Rf * 2.3, K.textura('lata314_' + (r.filme || 'x'), (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold ' + Math.round(h * 0.09) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(String(nomeRolo(r)).slice(0, 24), w / 2, h * 0.5); }, 256, 256), { seg: 36 }); }
  }
  CC.reg('rolo-filme', { rotulo: 'Rolo de filme de 35 mm (Lumière 17 m, bobina de 300 m, rolos feitos pelo Diretor)', icone: '🎞️', cat: 'eletronica', mao: true, nomeMao: 'o rolo de filme',
    modelos: {
      lumiere_saida: { rotulo: 'Rolo Lumière de 17 m — "A saída da fábrica" (1 perfuração redonda por lado/quadro)', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.032, Rf: 0.045, dados: roloDe({ modelo: 'lumiere_saida' }) }) },
      lumiere_trem: { rotulo: 'Rolo Lumière de 17 m — "A chegada do trem"', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.032, Rf: 0.045, dados: roloDe({ modelo: 'lumiere_trem' }) }) },
      lumiere_regador: { rotulo: 'Rolo Lumière de 17 m — "O regador regado"', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.032, Rf: 0.045, dados: roloDe({ modelo: 'lumiere_regador' }) }) },
      bobina_35mm: { rotulo: 'Bobina de 35 mm com 300 m (4 perfurações por quadro, ~11 min a 24 q/s) e lata', w: 0.32, d: 0.9, h: 0.3, build: (P, c) => rolo(P, c, { R: 0.122, Rf: 0.15, grande: true, lata: true, dados: roloDe({ modelo: 'bobina_35mm' }) }) },
      diretor: { rotulo: 'Rolo feito pelo 🎬 Diretor (quadros renderizados do filme do cenário)', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.028, Rf: 0.045 }) },
    },
    painelExtra: (obj) => { const r = roloDe(obj); return r ? '<div class="map-panel-section"><div class="map-panel-section-title">🎞️ Rolo</div><div style="font-size:12px">' + esc(nomeRolo(r)) + ' — ' + quadrosDo(r) + ' quadros, ' + fmtT(duracaoDo(r)) + ' a ' + (r.fps || 16) + ' q/s' + (r.metros ? ', ' + (+r.metros).toFixed(1).replace('.', ',') + ' m de filme' : '') + '</div></div>' : ''; },
  });

  /* ═════════ PROJEÇÃO DE VERDADE NO 3D ═════════ */
  const PJ = new Map();   /* obj.id → { plano, cone, cv, g2, tex, t, q, ultQ, img: Map, alvoT } */
  let lista = [], tLista = 0;
  function imagemQuadro(st, r, i) {
    const url = r.quadros[i % r.quadros.length]; let im = st.img.get(url);
    if (!im) { im = new Image(); im.src = url; st.img.set(url, im); if (st.img.size > 400) st.img.delete(st.img.keys().next().value); }
    return im.complete ? im : null;
  }
  /** desenha o quadro atual com a "cara" de filme: sépia, cintilação, poeira, riscos e o tremor da janela */
  function desenharQuadro(st, r, tFilme, q) {
    const g = st.g2, W = st.cv.width, H = st.cv.height;
    g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const tremX = (rnd(q, 11) - 0.5) * 3, tremY = (rnd(q, 12) - 0.5) * 3; g.translate(tremX, tremY);
    if (r.quadros && r.quadros.length) { const im = imagemQuadro(st, r, q); if (im) g.drawImage(im, 0, 0, W, H); }
    else if (r.ponta && tFilme < r.ponta) contagem(g, W, H, tFilme);
    else { const F = FILMES[r.filme] || FILMES.saida; F.desenhar(g, W, H, tFilme - (r.ponta || 0)); }
    g.restore();
    if (!r.cor) { try { const d = g.getImageData(0, 0, W, H), a = d.data; for (let i = 0; i < a.length; i += 4) { const y = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; a[i] = Math.min(255, y * 1.07 + 10); a[i + 1] = y * 0.97 + 4; a[i + 2] = y * 0.82; } g.putImageData(d, 0, 0); } catch (e) { /* ignora */ } }
    g.fillStyle = 'rgba(20,14,8,' + (0.08 + rnd(q, 13) * 0.12) + ')'; g.fillRect(0, 0, W, H);   /* cintilação de quadro a quadro */
    for (let i = 0; i < 6; i++) { if (rnd(q * 7 + i, 14) < 0.5) continue; g.fillStyle = rnd(i, q) < 0.5 ? 'rgba(10,8,5,.75)' : 'rgba(250,245,230,.7)'; g.beginPath(); g.arc(rnd(q, 15 + i) * W, rnd(q, 21 + i) * H, 0.6 + rnd(q, 27 + i) * 1.8, 0, TAU); g.fill(); }   /* poeira */
    const xr = (rnd(Math.floor(q / 40), 33) * W); g.strokeStyle = 'rgba(240,235,220,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(xr, 0); g.lineTo(xr + 2, H); g.stroke();   /* risco */
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    st.tex.needsUpdate = true;
  }
  function limpar(id, eng) { const st = PJ.get(id); if (!st) return; [st.plano, st.cone].forEach((m) => { if (m && m.parent) m.parent.remove(m); if (m) { m.geometry && m.geometry.dispose(); m.material && m.material.dispose(); } }); if (st.tex) st.tex.dispose(); PJ.delete(id); }
  function passo(dt, view, eng) {
    if (!eng || !eng.scene || !eng.THREE || !eng._group) { PJ.forEach((_, id) => limpar(id)); return; }
    const T = eng.THREE, agora = performance.now();
    if (agora - tLista > 700) { tLista = agora; lista = eng._group.children.filter((g) => g.userData && g.userData.objRef && g.userData.objRef.tipo === 'cinematografo'); const vivos = new Set(lista.map((g) => g.userData.objRef.id)); PJ.forEach((_, id) => { if (!vivos.has(id)) limpar(id); }); }
    lista.forEach((g) => {
      const o = g.userData.objRef; if (!o || !g.parent) return;
      const r = roloDe(o.rolo ? o : null), modelo = OD.modeloDe(o);
      if (!o.ligado || modelo === 'lumiere_camera') { limpar(o.id); return; }
      let st = PJ.get(o.id);
      if (!st) {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
        const plano = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false }));
        const cg = new T.CylinderGeometry(0.02, 1, 1, 24, 1, true); cg.translate(0, -0.5, 0); cg.rotateX(-Math.PI / 2);   /* ponta na origem, abre para +z */
        const cone = new T.Mesh(cg, new T.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
        plano.renderOrder = 5; cone.renderOrder = 4; plano.userData.naoPick = true; cone.userData.naoPick = true;
        eng.scene.add(plano); eng.scene.add(cone);
        st = { plano, cone, cv, g2: cv.getContext('2d'), tex, t: 0, ultQ: -1, img: new Map(), tRay: 0, hit: null, fim: false };
        PJ.set(o.id, st);
      }
      /* lente e direção */
      let lente = st.lente; if (!lente || !lente.parent) { lente = null; g.traverse((x) => { if (!lente && x.userData && x.userData.parte === 'lente') lente = x; }); st.lente = lente; }
      const pos = new T.Vector3(), q = new T.Quaternion(); (lente || g).getWorldPosition(pos); g.getWorldQuaternion(q);
      const dir = new T.Vector3(0, 0, 1).applyQuaternion(q).normalize(); pos.addScaledVector(dir, modelo === 'projetor_35mm' ? 0.15 : 0.065);
      if (agora - st.tRay > 250) {
        st.tRay = agora;
        const rc = new T.Raycaster(pos, dir, 0.05, 25), dentro = (m) => { let p = m; while (p) { if (p === g) return true; p = p.parent; } return false; };
        const hits = rc.intersectObjects((eng._pickMeshes || []).filter((m) => m && m.visible !== false && !dentro(m)), false);
        const h = hits.find((x) => x.face); st.hit = h ? { p: h.point.clone(), n: h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize(), d: h.distance } : null;
        if (st.hit && st.hit.n.dot(dir) > 0) st.hit.n.negate();
      }
      const d = st.hit ? st.hit.d : 6, razao = +o.cineRazao || 2, larg = d / razao, alt = larg * 0.75;
      /* imagem na superfície */
      st.plano.visible = !!st.hit;
      if (st.hit) { st.plano.position.copy(st.hit.p).addScaledVector(st.hit.n, 0.008); st.plano.lookAt(st.hit.p.clone().add(st.hit.n)); st.plano.scale.set(larg, alt, 1); }
      /* cone de luz */
      st.cone.position.copy(pos); st.cone.lookAt(pos.clone().addScaledVector(dir, 1)); st.cone.scale.set(larg / 2, alt / 2, d);
      /* filme correndo */
      const fps = +o.cineFps || (r && r.fps) || 16;
      if (!r) { const gx = st.g2; gx.fillStyle = 'rgb(' + (225 + Math.random() * 20) + ',' + (220 + Math.random() * 15) + ',200)'; gx.fillRect(0, 0, st.cv.width, st.cv.height); st.tex.needsUpdate = true; st.plano.material.opacity = 0.75; return; }   /* sem rolo: só a luz branca */
      st.plano.material.opacity = 1;
      const dur = quadrosDo(r) / fps;
      if (!st.fim) st.t += Math.min(0.1, dt || 0.016);
      if (st.t >= dur) { if (!st.fim) { st.fim = true; toast('🎞️ Fim do rolo "' + nomeRolo(r) + '" — o filme acabou (desligue e ligue de novo para rebobinar).'); } const gx = st.g2; gx.fillStyle = '#e8e2d0'; gx.fillRect(0, 0, st.cv.width, st.cv.height); st.tex.needsUpdate = true; return; }
      const qn = Math.floor(st.t * fps);
      if (qn !== st.ultQ) { st.ultQ = qn; desenharQuadro(st, r, qn / fps, qn); }
      st.plano.material.color.setScalar(0.88 + Math.sin(agora * 0.3) * 0.04 + rnd(qn, 40) * 0.08);   /* obturador: cintilação a 3 × fps */
    });
  }
  /* ═════════ [316ª] A FITA DE VERDADE ═════════
     Pedido: "os rolos de filme devem ter o filme verdadeiramente e ao projetar eles devem passar (a fita deve correr, andar na frente da
     lâmpada, verdadeiramente passando os quadros gravados nela)". Cada cinematógrafo com rolo ganha uma FITA 3D (35 mm de largura) que sai da
     bobina de cima, passa pela JANELA (entre a lâmpada/condensador e a objetiva) e vai para o saco (Lumière) ou para a bobina de baixo (35 mm).
     A textura da fita é uma tira com os QUADROS DO PRÓPRIO FILME (o mesmo desenho que é projetado), com as perfurações (1 redonda por lado no
     Lumière; 4 retangulares no 35 mm) e o passo de 19 mm. Ligado, a fita anda pelo MOVIMENTO INTERMITENTE: em 1/4 do tempo de cada quadro a
     garra (ou a cruz de malta) puxa um quadro e o obturador tapa a luz; nos outros 3/4 o quadro fica parado na janela — e é exatamente o
     quadro projetado na parede. O filme enrolado na bobina de cima diminui e o da de baixo cresce (área da coroa ∝ comprimento). */
  const FT = new Map();   /* obj.id → { mesh, mat, tex, cv, g2, N, rh, sGate, linhas: Map(fila → quadro), passo, comp, g } */
  const N_FT = 72;   /* filas da tira (mais que os quadros visíveis do carretel de cima ao de baixo) */
  function caminhoFita(modelo) {
    if (modelo === 'projetor_35mm') return { pts: [[0.135, 1.515], [0.112, 1.4], [0.105, 1.36], [0.115, 1.29], [0.1, 1.24], [0.105, 1.2], [0.105, 1.13], [0.105, 1.06], [0.12, 1.0], [0.09, 0.94], [0.06, 0.89], [0.035, 0.84], [0.0, 0.78]], gate: [0.105, 1.13], perf: '4p', recolhe: [-0.05, 0.78] };
    const H0 = modelo === 'lumiere_camera' ? 1.05 : 0;
    return { pts: [[0.077, H0 + 0.228], [0.075, H0 + 0.2], [0.07, H0 + 0.16], [0.07, H0 + 0.1], [0.07, H0 + 0.045], [0.08, H0 + 0.022], [0.1, H0 + 0.012], ...(modelo === 'lumiere_camera' ? [[0.07, H0 + 0.005]] : [[0.13, H0 + 0.006], [0.17, 0.005], [0.21, 0.004]])], gate: [0.07, H0 + 0.1], perf: 'lumiere' };
  }
  /** desenha o quadro q do rolo r num retângulo (x, y, w, h) do canvas da fita */
  const tmpQ = document.createElement('canvas'); tmpQ.width = 96; tmpQ.height = 72; const tmpG = tmpQ.getContext('2d');
  function quadroNaFita(g, x, y, w, h, r, q, fps, perf) {
    g.fillStyle = '#d9cfb8'; g.fillRect(x, y, w, h);   /* base do filme (positivo, translúcida) */
    const ix = x + w * 0.14, iw = w * 0.72, iy = y + h * 0.06, ih = h * 0.88;
    let ok = false;
    try {
      if (r.quadros && r.quadros.length) { const im = FT_IMG.get(r.quadros[q % r.quadros.length]); if (im && im.complete && im.naturalWidth) { tmpG.drawImage(im, 0, 0, 96, 72); ok = true; } else carregarImg(r.quadros[q % r.quadros.length]); }
      else if (r.ponta && q / fps < r.ponta) { contagem(tmpG, 96, 72, q / fps); ok = true; }
      else { (FILMES[r.filme] || FILMES.saida).desenhar(tmpG, 96, 72, q / fps - (r.ponta || 0)); ok = true; }
    } catch (e) { ok = false; }
    if (ok) { g.save(); try { g.filter = 'sepia(0.85) contrast(1.05)'; } catch (e) { /* sem filtro */ } g.drawImage(tmpQ, ix, iy, iw, ih); g.restore(); } else { g.fillStyle = '#6b604d'; g.fillRect(ix, iy, iw, ih); }
    g.fillStyle = '#1b140c'; g.fillRect(x, y + h - 1, w, 1);   /* linha entre quadros */
    g.fillStyle = '#120d07';
    if (perf === 'lumiere') [0.07, 0.93].forEach((fx) => { g.beginPath(); g.arc(x + w * fx, y + h / 2, w * 0.035, 0, TAU); g.fill(); });
    else for (let k = 0; k < 4; k++) [0.07, 0.93].forEach((fx) => g.fillRect(x + w * fx - w * 0.028, y + (k + 0.28) * h / 4, w * 0.056, h / 4 * 0.45));
  }
  const FT_IMG = new Map(); function carregarImg(url) { if (FT_IMG.has(url)) return; const im = new Image(); im.src = url; FT_IMG.set(url, im); if (FT_IMG.size > 300) FT_IMG.delete(FT_IMG.keys().next().value); }
  function montarFita(g, o, r, T) {
    const modelo = OD.modeloDe(o), cm = caminhoFita(modelo), P0 = cm.pts.map(([z, y]) => new T.Vector3(0, y, z));
    const curva = new T.CatmullRomCurve3(P0, false, 'centripetal'), n = 90, pts = curva.getSpacedPoints(n), L = curva.getLength(), passoQ = PASSO_LUMIERE;
    /* posição da janela ao longo da fita */
    let sGate = 0, best = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p.y - cm.gate[1], p.z - cm.gate[0]); if (d < best) { best = d; sGate = i / n * L; } });
    const pos = [], uv = [], idx = [], larg = 0.035;
    pts.forEach((p, i) => { const sv = i / n * L / passoQ / N_FT; pos.push(-larg / 2, p.y, p.z, larg / 2, p.y, p.z); uv.push(0, sv, 1, sv); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const rh = 36, cw = 64, cv = document.createElement('canvas'); cv.width = cw; cv.height = rh * N_FT; const g2 = cv.getContext('2d');
    const tex = new T.CanvasTexture(cv); tex.wrapS = T.ClampToEdgeWrapping; tex.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
    const mesh = new T.Mesh(geo, mat); mesh.name = 'fita316'; mesh.userData.naoPick = true; mesh.raycast = () => {};
    /* janela iluminada (atrás do quadro, do lado da lâmpada) */
    const luz = new T.Mesh(new T.PlaneGeometry(0.03, 0.022), new T.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); luz.position.set(0, cm.gate[1], cm.gate[0] - 0.004); luz.raycast = () => {};
    const grp = new T.Group(); grp.name = 'fita316-grupo'; grp.add(mesh); grp.add(luz); g.add(grp);
    const F = { grp, mesh, mat, tex, cv, g2, rh, cw, sGate, passo: passoQ, comp: L, perf: cm.perf, linhas: new Map(), g, luz, chave: JSON.stringify([r.filme, r.metros, (r.quadros || []).length, modelo]) };
    return F;
  }
  /** garante que as filas da tira em volta da janela têm os quadros certos (a janela vê o quadro qn) */
  function encherFita(F, r, qn, fps) {
    const visiveis = Math.ceil(F.comp / F.passo) + 2, qs = quadrosDo(r), atras = Math.ceil(F.sGate / F.passo) + 1, frente = visiveis - atras + 1;
    let mudou = false;
    for (let f = qn - frente; f <= qn + atras; f++) {
      const fila = ((-f % N_FT) + N_FT) % N_FT; if (F.linhas.get(fila) === f) continue; F.linhas.set(fila, f); mudou = true;
      const y = F.cv.height - (fila + 1) * F.rh;
      if (f < 0 || f >= qs) { F.g2.fillStyle = f < 0 ? '#2b2116' : '#1c140c'; F.g2.fillRect(0, y, F.cw, F.rh); F.g2.fillStyle = '#0d0905'; [0.07, 0.93].forEach((fx) => F.g2.fillRect(F.cw * fx - 2, y + F.rh * 0.3, 4, F.rh * 0.4)); continue; }   /* ponta (líder) */
      quadroNaFita(F.g2, 0, y, F.cw, F.rh, r, f, fps, F.perf);
    }
    if (mudou) F.tex.needsUpdate = true;
  }
  function fitas(dt, eng) {
    const T = eng.THREE;
    const vivos = new Set();
    lista.forEach((g) => {
      const o = g.userData.objRef; if (!o || !g.parent) return; const r = roloDe(o.rolo ? o : null); if (!r) return;
      vivos.add(o.id);
      let F = FT.get(o.id); const chave = JSON.stringify([r.filme, r.metros, (r.quadros || []).length, OD.modeloDe(o)]);
      if (F && (F.g !== g || !F.grp.parent || F.chave !== chave)) { tirarFita(o.id); F = null; }
      if (!F) { F = montarFita(g, o, r, T); FT.set(o.id, F); }
      const st = PJ.get(o.id), fps = +o.cineFps || r.fps || 16, ligado = !!o.ligado, dur = quadrosDo(r) / fps;
      if (ligado && OD.modeloDe(o) === 'lumiere_camera') { F.tCam = Math.min(dur, (F.tCam || 0) + Math.min(0.1, dt || 0.016)); }
      const t = st ? Math.min(st.t, dur) : (OD.modeloDe(o) === 'lumiere_camera' && ligado ? F.tCam : 0); if (!ligado) F.tCam = 0;
      const fq = t * fps, qn = Math.floor(fq), fase = fq - qn, puxa = ligado && fase < 0.25 && t < dur ? (1 - Math.cos(fase / 0.25 * Math.PI)) / 2 : 1;
      const posF = qn - 1 + puxa;   /* em quadros: o quadro qn chega na janela no fim da puxada */
      encherFita(F, r, qn, fps);
      F.tex.offset.y = (((-posF - F.sGate / F.passo + 0.5) / N_FT) % 1 + 1) % 1;
      F.luz.material.opacity = ligado && OD.modeloDe(o) !== 'lumiere_camera' ? (puxa < 1 ? 0.15 : 0.85) : 0;
      /* filme enrolado: a bobina de cima esvazia, a de baixo enche */
      const frac = dur > 0 ? Math.min(1, t / dur) : 0;
      if (F.fracAnt !== frac) { F.fracAnt = frac; g.traverse((x) => { const a = x.userData && x.userData.filmeAnel316; if (!a) return; const k = a.papel === 'rec' ? Math.sqrt(Math.max(0.0001, frac)) : Math.sqrt(Math.max(0.0025, 1 - frac)); const R = Math.sqrt(a.Ri * a.Ri + (a.Re * a.Re - a.Ri * a.Ri) * k * k); x.scale.set(1, R / a.Re, R / a.Re); x.visible = R > a.Ri * 1.08; }); }
    });
    FT.forEach((F, id) => { if (!vivos.has(id)) tirarFita(id); });
  }
  function tirarFita(id) { const F = FT.get(id); if (!F) return; if (F.grp.parent) F.grp.parent.remove(F.grp); F.mesh.geometry.dispose(); F.mat.dispose(); F.tex.dispose(); F.luz.geometry.dispose(); F.luz.material.dispose(); FT.delete(id); }
  (function gancho() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(gancho, 400); return; } if (E._cine314) return; E._cine314 = true; E.porQuadro.push((dt, view, eng) => { const en = eng || (view && view._engine); try { passo(dt, view, en); } catch (er) { /* ignora */ } try { if (en && en.THREE && en._group) fitas(dt, en); } catch (er) { console.warn('[316ª] fita', er); } }); })();
  /* desligar e ligar de novo = rebobinar (a projeção recomeça do início) */
  (function rebobinar() { setInterval(() => { PJ.forEach((st, id) => { const g = lista.find((x) => x.userData.objRef && x.userData.objRef.id === id); if (!g || !g.userData.objRef.ligado) limpar(id); }); }, 500); })();

  /* ═════════ TROCAR O ROLO (mão) ═════════ */
  function gravarObj(o, patch) { if (CC.gravarObj) CC.gravarObj(o, patch); else Object.assign(o, patch); }
  (function ganchos() {
    const I = window.Interacao, M = window.MaoItens;
    if (!I || !I.registrar || !M || !M.registrarAlvos) { setTimeout(ganchos, 600); return; }
    if (I._cine314) return; I._cine314 = true;
    I.registrar({ id: 'cinema-rolo-314', prioridade: 35, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'cinematografo' || m.dist > 2.5 || (m.parte !== 'rolo' && m.parte !== 'recolhe') || M.segurando()) return null;
      const r = roloDe(o.rolo ? o : null); if (!r) return { rotulo: 'carretel vazio (traga um rolo de filme na mão)', executar: () => toast('🎞️ O carretel está vazio: pegue um rolo de filme (E) e mire o cinematógrafo.') };
      return { rotulo: 'tirar o rolo "' + nomeRolo(r) + '"', executar: () => {
        const V = window.View3D; const modelo = r.quadros ? 'diretor' : (Object.keys(ROLOS).find((k) => ROLOS[k].filme === r.filme && ROLOS[k].metros === r.metros) || 'diretor');
        gravarObj(o, { rolo: null, ligado: false }); limpar(o.id);
        M.segurar(V, 'rolo-filme', { modelo, rolo: r, nome: 'Rolo — ' + nomeRolo(r) });
      } };
    } });
    M.registrarAlvos((view, tipo, mao) => {
      if (tipo !== 'rolo-filme' || !mao) return [];
      const eng = view._engine, T = eng && eng.THREE, cam = view._camera; if (!T || !cam) return [];
      const out = [];
      (eng._group.children || []).forEach((g) => {
        const o = g.userData && g.userData.objRef; if (!o || o.tipo !== 'cinematografo' || Math.hypot(o.x - cam.x, o.y - cam.z) > 2.5) return;
        let car = null; g.traverse((x) => { if (!car && x.userData && x.userData.parte === 'rolo') car = x; });
        const w = new T.Vector3(); (car || g).getWorldPosition(w);
        out.push({ w, q: new T.Quaternion(), livre: true, rotulo: o.nome || 'cinematógrafo', acao: '🎞️ Carregar o rolo no ' + (o.nome || 'cinematógrafo'), encaixar: (dados) => {
          const novo = roloDe(dados); if (!novo) return; const antigo = roloDe(o.rolo ? o : null);
          gravarObj(o, { rolo: JSON.parse(JSON.stringify(novo)) }); limpar(o.id);
          toast('🎞️ Rolo "' + nomeRolo(novo) + '" carregado' + (antigo ? ' — o anterior veio para a mão' : '') + '. E no aparelho liga a projeção.');
          if (antigo) setTimeout(() => { try { M.segurar(view, 'rolo-filme', { modelo: antigo.quadros ? 'diretor' : (Object.keys(ROLOS).find((k) => ROLOS[k].filme === antigo.filme) || 'diretor'), rolo: antigo, nome: 'Rolo — ' + nomeRolo(antigo) }); } catch (e) { /* ignora */ } }, 60);
        } });
      });
      return out;
    });
  })();

  /* ═════════ O DIRETOR PRODUZ ROLOS ═════════ */
  async function gerarRoloDoDiretor(botao) {
    const C = window.CinemaTour, CD = window.CinemaDiretor, V = window.View3D;
    if (!C || !CD || !CD.renderMini || !V || !V._engine) { toast('Abra o 3D e o 🎬 Diretor para fazer um rolo.', 'warn'); return null; }
    const F = C.filmeAtual && C.filmeAtual(); const T = F ? C.duracao(F) : 0;
    if (!T) { toast('O filme do Diretor está vazio: acrescente tomadas primeiro.', 'warn'); return null; }
    const fps = 16, dur = Math.min(T, 12), n = Math.max(1, Math.round(dur * fps)), W = 160, H = 120, quadros = [];
    const rot0 = botao ? botao.textContent : '';
    for (let i = 0; i < n; i++) {
      const p = C.poseFilme(F, i / fps); if (!p) break;
      const cv = CD.renderMini(p, W, H); if (!cv) break;
      try { if (p.over && C.desenharOver) C.desenharOver(cv.getContext('2d'), W, H, p.over, false); } catch (e) { /* ignora */ }
      quadros.push(cv.toDataURL('image/jpeg', 0.62));
      if (botao) botao.textContent = '🎞️ ' + Math.round((i + 1) / n * 100) + '%';
      if (i % 4 === 3) await new Promise((r) => requestAnimationFrame(() => r()));
    }
    if (botao) botao.textContent = rot0;
    if (!quadros.length) { toast('Não consegui renderizar os quadros (o 3D está aberto?).', 'error'); return null; }
    const nome = (F.nome || 'Filme do Diretor') + ' — ' + new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const rolo_ = { filme: 'diretor', nome, fps, quadros, metros: +(quadros.length * PASSO_4P).toFixed(2), cor: true };
    const ok = window.MaoItens && MaoItens.segurar(V, 'rolo-filme', { modelo: 'diretor', rolo: rolo_, nome: 'Rolo — ' + nome });
    toast(ok ? '🎞️ Rolo pronto (' + quadros.length + ' quadros, ' + rolo_.metros.toFixed(2).replace('.', ',') + ' m) — está na mão: E deixa no cenário; mire um cinematógrafo e E para carregar.' : '🎞️ Rolo pronto.');
    return rolo_;
  }
  (function diretor() {
    const CD = window.CinemaDiretor; if (!CD || !CD.abrir) { setTimeout(diretor, 800); return; } if (CD.abrir._rolo314) return;
    const a0 = CD.abrir;
    CD.abrir = function () {
      const r = a0.apply(this, arguments);
      try {
        const jan = document.querySelector('.cinDir'), ref = jan && jan.querySelector('[data-d="render"]');
        if (ref && !jan.querySelector('[data-rolo314]')) { const b = document.createElement('button'); b.type = 'button'; b.dataset.rolo314 = '1'; b.textContent = '🎞️ Rolo'; b.title = 'Fazer um rolo de filme para o cinematógrafo com este filme (até 12 s a 16 quadros/s) — o rolo vem para a mão e pode ser deixado no cenário'; b.addEventListener('click', (e) => { e.stopPropagation(); if (b.disabled) return; b.disabled = true; gerarRoloDoDiretor(b).finally(() => { b.disabled = false; }); }); ref.parentElement.insertBefore(b, ref); }
      } catch (e) { /* ignora */ }
      return r;
    };
    CD.abrir._rolo314 = true;
  })();

  /* ═════════ MODO ESTUDO (como funciona) ═════════ */
  const ROTEIRO = [
    { parte: 'lampada', t: 'A lâmpada da lanterna (no início, arco voltaico ou luz oxi-hídrica) gera uma luz muito forte. O condensador, duas lentes grossas, junta essa luz na janela do filme.' },
    { parte: 'filme', t: 'O filme de 35 milímetros desce do carretel de cima. No Cinematógrafo Lumière, cada quadro tem uma perfuração redonda de cada lado; no padrão de Edison, que venceu, são quatro perfurações retangulares de cada lado.' },
    { parte: 'garra', t: 'A garra entra nas perfurações e puxa o filme exatamente um quadro, 19 milímetros, e sai. O filme fica PARADO na janela enquanto a imagem é projetada: é o movimento intermitente.' },
    { parte: 'obturador', t: 'O obturador gira na frente da janela e tapa a luz enquanto a garra puxa o filme, para não aparecer o borrão do movimento. Ele também pisca mais vezes por quadro, e o olho não percebe a cintilação.' },
    { parte: 'lente', t: 'A objetiva forma a imagem do quadro, invertida e ampliada, na tela. Quanto mais longe a tela, maior a imagem: a largura é a distância dividida pela razão de projeção.' },
    { parte: 'manivela', t: 'No Cinematógrafo, o operador girava a manivela duas voltas por segundo: dezesseis quadros por segundo. Mais rápido, as pessoas andam depressa; mais devagar, em câmera lenta.' },
    { parte: 'metros', t: 'Agora a conta: dezessete metros de filme divididos por dezenove milímetros dão cerca de novecentos quadros. A dezesseis quadros por segundo, são uns cinquenta e seis segundos. Muitos metros, poucos segundos!' },
    { parte: 'lumiere', t: 'Louis e Auguste Lumière filmaram A saída da fábrica em Lyon, em março de 1895, e fizeram a primeira sessão paga de cinema em 28 de dezembro de 1895, no Salão Indiano do Grand Café, em Paris.' },
  ];
  function falar(txt, on) { try { if (!on || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; const v = speechSynthesis.getVoices().find((x) => /^pt/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { /* ignora */ } }
  let J = null;
  function estudoCss() {
    if (!document.getElementById('cine314-css')) { const s = document.createElement('style'); s.id = 'cine314-css'; s.textContent = '.cineE{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10500;width:min(940px,96vw);max-height:94vh;overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px system-ui}.cineE .cab{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #334155;cursor:move}.cineE .cab b{flex:1}.cineE canvas{display:block;width:100%;background:#020617}.cineE .ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:8px 12px}.cineE .txt{padding:6px 14px 12px;line-height:1.5}.cineE .txt h4{margin:8px 0 4px}.cineE .rot{background:#1e293b;border-radius:8px;padding:8px 12px;margin:0 12px 10px}.cineE .rot[hidden]{display:none}.cineE button,.cineE select,.cineE input[type=number]{font:inherit;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer}.cineE button:hover{border-color:#60a5fa}.cineE .abas button.on{background:#2563eb;color:#fff}@media (max-width:560px){.cineE .ctl{gap:6px}}'; document.head.appendChild(s); }
  }
  function estudo(opc) {
    const o = opc || {}; if (J) { J._parar(); J.remove(); J = null; }
    estudoCss();
    const el = document.createElement('div'); el.className = 'cineE';
    el.innerHTML = '<div class="cab"><b>🎞️ Cinematógrafo — como funciona</b><label><input type="checkbox" data-a="voz"' + (o.voz ? ' checked' : '') + '> voz</label><button data-a="x">✕</button></div>'
      + '<canvas width="920" height="400"></canvas>'
      + '<div class="ctl"><label>Quadros/s <input type="range" min="1" max="24" value="16" data-a="fps"> <span data-v="fps">16</span></label>'
      + '<label>Câmera lenta <select data-a="lento"><option value="1">tempo real</option><option value="4">×1/4</option><option value="16" selected>×1/16</option><option value="64">×1/64</option></select></label>'
      + '<label>Filme <select data-a="filme">' + Object.keys(ROLOS).map((k) => '<option value="' + k + '">' + esc(FILMES[ROLOS[k].filme].nome) + '</option>').join('') + '</select></label>'
      + '<button data-a="pausa">⏸</button><button data-a="zerar">⟲ Zerar</button><button data-a="rot">▶ Roteiro guiado</button></div>'
      + '<div class="rot" data-rot hidden></div>'
      + '<div class="ctl abas"><button data-aba="como" class="on">⚙️ Como funciona</button><button data-aba="metros">📏 Metros × segundos</button><button data-aba="lumiere">🎬 Os Lumière e o primeiro filme</button><button data-a="m3d" title="Os modelos do catálogo em 3D, funcionando">🧊 Modelo 3D</button></div><div class="txt" data-txt></div>';
    document.body.appendChild(el); J = el;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cab')); } catch (e) { /* ignora */ }
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const st = { fps: 16, lento: 16, rolo: 'lumiere_saida', t: 0, pausa: false, voz: !!o.voz, real: 0, destaque: null, iRot: -1, tRot: 0 };
    const fc = document.createElement('canvas'); fc.width = 192; fc.height = 144; const fst = { cv: fc, g2: fc.getContext('2d'), tex: { needsUpdate: false }, img: new Map() };
    const TXT = {
      como: '<h4>As peças</h4><p><b>Lâmpada e condensador</b>: a luz forte é concentrada na janela. <b>Filme</b>: tira de 35 mm de celuloide com as fotos (quadros) em sequência e as perfurações nas bordas. <b>Garra</b> (no Cinematógrafo Lumière, um par de dentes movido por um excêntrico; nos projetores posteriores, a cruz de malta): puxa um quadro e solta — o filme para na janela. <b>Obturador</b>: tapa a luz durante o puxão. <b>Objetiva</b>: projeta a imagem ampliada. <b>Manivela</b>: 2 voltas por segundo = 16 quadros/s (8 quadros por volta).</p><p>O olho junta as fotos paradas, uma depois da outra, num movimento contínuo. Com uma só piscada de luz por quadro a 16 q/s, a tela cintila; por isso o obturador corta a luz 2 ou 3 vezes por quadro (32–48 piscadas/s).</p><p>Na projeção do Cinematógrafo o filme não era enrolado de novo: ele descia para um saco de pano e depois era rebobinado à mão.</p>',
      metros: '<h4>Por que vários metros duram só alguns segundos?</h4><p>Cada quadro ocupa <b>19 mm</b> de filme (o passo de 35 mm). Um segundo de filme é o número de quadros por segundo vezes 19 mm:</p><ul><li>a 16 q/s (Lumière): 16 × 19 mm = <b>0,30 m por segundo</b> → 17 m ≈ 895 quadros ≈ <b>56 s</b> (as cópias conhecidas de "A saída da fábrica" têm cerca de 46–50 s);</li><li>a 24 q/s (cinema sonoro, desde 1927): 24 × 19 mm = <b>0,456 m por segundo</b> = 27,4 m por minuto → uma bobina de 300 m ≈ <b>11 min</b>; um longa de 2 h ≈ 3,3 km de filme.</li></ul><p>Calcule: <input type="number" data-a="m" value="17" min="0.1" step="0.1" style="width:6em"> m a <input type="number" data-a="q" value="16" min="1" max="60" style="width:4em"> q/s = <b data-v="calc"></b></p>',
      lumiere: '<h4>Os irmãos Lumière e o primeiro filme</h4><p><b>Auguste (1862–1954) e Louis (1864–1948) Lumière</b>, filhos do fotógrafo Antoine Lumière, dirigiam em Lyon (França) uma grande fábrica de chapas fotográficas. Em 1894–1895 criaram o <b>Cinématographe</b> (patente de 13/02/1895): uma caixa de madeira de uns 5 kg, movida a manivela, que era ao mesmo tempo <b>câmera, copiadora e projetor</b> — bem mais leve que o Kinetógrafo de Edison, que não projetava (o Kinetoscópio era visto por uma pessoa de cada vez).</p><p><b>"A saída da fábrica Lumière em Lyon"</b> (La Sortie de l\'usine Lumière à Lyon) é considerado o primeiro filme do Cinematógrafo: operários saindo pelo portão da fábrica, filmados em março de 1895 (há três versões), projetado pela primeira vez em 22/03/1895 numa reunião da Sociedade de Fomento à Indústria Nacional, em Paris.</p><p>Em <b>28 de dezembro de 1895</b>, no Salon Indien do Grand Café (Boulevard des Capucines, Paris), foi a primeira sessão de cinema paga: 10 filmes curtos, uns 20 minutos, para 33 espectadores. Entre os primeiros filmes estão "O regador regado" (a primeira comédia) e "A chegada do trem à estação de La Ciotat" (1896).</p>',
    };
    const txt = el.querySelector('[data-txt]');
    const calc = () => { const m = +(el.querySelector('[data-a="m"]') || {}).value || 0, q = +(el.querySelector('[data-a="q"]') || {}).value || 16, n = Math.round(m / 0.019), s = n / q; const b = el.querySelector('[data-v="calc"]'); if (b) b.textContent = n + ' quadros = ' + (s < 120 ? s.toFixed(1).replace('.', ',') + ' s' : fmtT(s) + ' min'); };
    const aba = (k) => { el.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); txt.innerHTML = TXT[k]; if (k === 'metros') { txt.querySelectorAll('input').forEach((i) => i.addEventListener('input', calc)); calc(); } };
    el.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => aba(b.dataset.aba); }); aba(o.aba || 'como');
    el.querySelector('[data-a="fps"]').oninput = (e) => { st.fps = +e.target.value; el.querySelector('[data-v="fps"]').textContent = st.fps; };
    el.querySelector('[data-a="lento"]').onchange = (e) => { st.lento = +e.target.value; };
    el.querySelector('[data-a="filme"]').onchange = (e) => { st.rolo = e.target.value; st.t = 0; };
    el.querySelector('[data-a="pausa"]').onclick = (e) => { st.pausa = !st.pausa; e.target.textContent = st.pausa ? '▶' : '⏸'; };
    el.querySelector('[data-a="zerar"]').onclick = () => { st.t = 0; };
    el.querySelector('[data-a="voz"]').onchange = (e) => { st.voz = e.target.checked; if (!st.voz) try { speechSynthesis.cancel(); } catch (er) { /* ignora */ } };
    const rotEl = el.querySelector('[data-rot]');
    const passoRot = (i) => { clearTimeout(st.tRot); if (i >= ROTEIRO.length) { st.iRot = -1; st.destaque = null; rotEl.hidden = true; return; } st.iRot = i; const R = ROTEIRO[i]; st.destaque = R.parte; rotEl.hidden = false; rotEl.innerHTML = '<b>' + (i + 1) + '/' + ROTEIRO.length + '</b> ' + R.t + ' <button data-a="prox">Próximo ▶</button>'; rotEl.querySelector('[data-a="prox"]').onclick = () => passoRot(i + 1); if (R.parte === 'metros') aba('metros'); if (R.parte === 'lumiere') aba('lumiere'); falar(R.t, st.voz); st.tRot = setTimeout(() => passoRot(i + 1), Math.max(7000, R.t.length * 75)); };
    el.querySelector('[data-a="rot"]').onclick = () => passoRot(0);
    { const b3 = el.querySelector('[data-a="m3d"]'); if (b3) b3.onclick = () => estudo3D({ modelo: o.obj ? OD.modeloDe(o.obj) : undefined }); }   /* [318ª] */
    if (o.roteiro) setTimeout(() => passoRot(0), 300);
    let raf = 0, t0 = performance.now();
    const quadro = () => {
      const agora = performance.now(), dt = Math.min(0.1, (agora - t0) / 1000); t0 = agora;
      if (!st.pausa) st.t += dt / st.lento;
      const r = ROLOS[st.rolo], nq = st.t * st.fps, qi = Math.floor(nq), fase = nq - qi;   /* fase do ciclo de um quadro */
      const puxa = fase > 0.72, k = puxa ? (fase - 0.72) / 0.28 : 0, kk = k * k * (3 - 2 * k);   /* garra: puxa nos últimos 28 % do ciclo */
      const fechado = fase > 0.68 || (fase > 0.3 && fase < 0.38);   /* obturador: pá principal (puxão) + pá extra contra a cintilação */
      g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
      const dest = (p) => st.destaque === p;
      const marca = (x, y, w, h, p) => { if (!dest(p)) return; g.save(); g.strokeStyle = '#facc15'; g.lineWidth = 3; g.setLineDash([6, 4]); g.strokeRect(x - 6, y - 6, w + 12, h + 12); g.restore(); };
      /* lâmpada e lanterna */
      const lx = 40, ly = 130; g.fillStyle = '#1f2937'; g.fillRect(lx, ly, 120, 140); g.fillStyle = '#111827'; g.fillRect(lx + 45, ly - 40, 30, 40);
      const gl = g.createRadialGradient(lx + 60, ly + 70, 4, lx + 60, ly + 70, 50); gl.addColorStop(0, '#fffbe6'); gl.addColorStop(0.4, '#fde68a'); gl.addColorStop(1, 'rgba(253,230,138,0)'); g.fillStyle = gl; g.beginPath(); g.arc(lx + 60, ly + 70, 50, 0, TAU); g.fill();
      g.fillStyle = '#94a3b8'; g.font = '12px system-ui'; g.fillText('lâmpada', lx + 34, ly + 160); marca(lx, ly, 120, 140, 'lampada');
      /* condensador */
      g.fillStyle = 'rgba(186,230,253,.55)'; g.beginPath(); g.ellipse(lx + 150, ly + 70, 12, 55, 0, 0, TAU); g.fill(); g.fillStyle = '#94a3b8'; g.fillText('condensador', lx + 115, ly + 160);
      /* feixe até a janela */
      g.fillStyle = 'rgba(253,230,138,.12)'; g.beginPath(); g.moveTo(lx + 150, ly + 15); g.lineTo(300, ly + 50); g.lineTo(300, ly + 90); g.lineTo(lx + 150, ly + 125); g.fill();
      /* filme passando na janela (vertical) */
      const fx = 300, fw = 46, qh = 60, off = kk * qh;   /* 1 quadro = 19 mm → 60 px */
      g.save(); g.beginPath(); g.rect(fx, 20, fw, H - 40); g.clip();
      for (let i = -3; i < 8; i++) {
        const y = 40 + (i - 0) * qh + off - (qi % 1) * qh; g.fillStyle = '#3b2a17'; g.fillRect(fx, y, fw, qh);
        g.fillStyle = '#a89878'; g.fillRect(fx + 8, y + 4, fw - 16, qh - 8);
        g.fillStyle = '#efe7d6'; if (r.perf === 'lumiere') { [fx + 4, fx + fw - 4].forEach((x) => { g.beginPath(); g.arc(x, y + qh / 2, 2.6, 0, TAU); g.fill(); }); } else for (let p = 0; p < 4; p++) [fx + 2, fx + fw - 5].forEach((x) => g.fillRect(x, y + 6 + p * 13, 3, 6));
        g.fillStyle = '#6b5a40'; g.font = '10px system-ui'; g.fillText(String(qi - i + 2), fx + 15, y + qh / 2 + 4);
      }
      g.restore(); g.strokeStyle = '#64748b'; g.strokeRect(fx - 2, ly + 40, fw + 4, qh); g.fillStyle = '#94a3b8'; g.fillText('janela', fx - 46, ly + 74); g.fillText('filme ' + (r.perf === 'lumiere' ? '(1 perf. redonda)' : '(4 perfurações)'), fx - 20, H - 6); marca(fx, 20, fw, H - 40, 'filme');
      /* garra (entra nas perfurações e puxa) */
      const gy = ly + 40 + (puxa ? kk * qh : 0), gx = fx + fw + (puxa ? 2 : 14);
      g.strokeStyle = '#f59e0b'; g.lineWidth = 4; g.beginPath(); g.moveTo(fx + fw + 50, gy); g.lineTo(gx, gy); g.lineTo(gx - 6, gy + 4); g.stroke(); g.fillStyle = '#94a3b8'; g.fillText('garra', fx + fw + 14, gy + 20); marca(fx + fw, ly + 20, 60, qh + 60, 'garra');
      /* obturador (disco girando) */
      const ox = 425, oy = ly + 70, ang = fase * TAU;
      g.fillStyle = '#334155'; g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, 46, ang - 0.6, ang + 0.6); g.fill(); g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, 46, ang + Math.PI - 0.25, ang + Math.PI + 0.25); g.fill();
      g.strokeStyle = '#475569'; g.beginPath(); g.arc(ox, oy, 46, 0, TAU); g.stroke(); g.fillStyle = fechado ? '#ef4444' : '#22c55e'; g.beginPath(); g.arc(ox, oy, 6, 0, TAU); g.fill();
      g.fillStyle = '#94a3b8'; g.fillText('obturador ' + (fechado ? '(tapando)' : '(aberto)'), ox - 50, oy + 66); marca(ox - 46, oy - 46, 92, 92, 'obturador');
      /* objetiva */
      g.fillStyle = '#b08d3c'; g.fillRect(470, ly + 45, 60, 50); g.fillStyle = 'rgba(186,230,253,.6)'; g.fillRect(528, ly + 48, 6, 44); g.fillStyle = '#94a3b8'; g.fillText('objetiva', 476, ly + 112); marca(470, ly + 45, 64, 50, 'lente');
      /* manivela */
      const ma = (st.t * st.fps / 8) * TAU; g.strokeStyle = '#a16207'; g.lineWidth = 5; g.beginPath(); g.arc(380, 60, 18, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(380, 60); g.lineTo(380 + Math.cos(ma) * 28, 60 + Math.sin(ma) * 28); g.stroke(); g.fillStyle = '#94a3b8'; g.fillText('manivela (8 quadros/volta)', 330, 26); marca(352, 32, 56, 56, 'manivela');
      /* feixe para a tela e a imagem */
      const sx = 640, sy = 40, sw = 260, sh = 195;
      if (!fechado) { g.fillStyle = 'rgba(255,248,220,.10)'; g.beginPath(); g.moveTo(534, ly + 55); g.lineTo(sx, sy); g.lineTo(sx, sy + sh); g.lineTo(534, ly + 85); g.fill(); }
      g.fillStyle = '#e5e7eb'; g.fillRect(sx - 4, sy - 4, sw + 8, sh + 8);
      if (fst.ultQ !== qi) { fst.ultQ = qi; desenharQuadro(fst, Object.assign({ nome: '' }, r), qi / st.fps, qi); }
      g.drawImage(fc, sx, sy, sw, sh); if (fechado) { g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(sx, sy, sw, sh); }
      g.fillStyle = '#94a3b8'; g.fillText('tela', sx + sw / 2 - 10, sy + sh + 18);
      /* contadores */
      const metros = qi * 0.019, seg = qi / st.fps;
      g.fillStyle = '#e2e8f0'; g.font = 'bold 14px system-ui'; g.fillText('quadro ' + qi + '  ·  ' + metros.toFixed(2).replace('.', ',') + ' m de filme  ·  ' + seg.toFixed(2).replace('.', ',') + ' s de filme', 560, H - 70);
      g.font = '12px system-ui'; g.fillStyle = '#94a3b8'; g.fillText('rolo de ' + r.metros + ' m = ' + Math.round(r.metros / 0.019) + ' quadros = ' + fmtT(r.metros / 0.019 / st.fps) + ' a ' + st.fps + ' q/s', 560, H - 50);
      g.fillText('câmera lenta ×1/' + st.lento + ' — ' + (puxa ? 'a garra PUXA o filme (obturador fechado)' : 'filme PARADO na janela: a imagem aparece'), 560, H - 32);
      if (dest('metros')) { g.strokeStyle = '#facc15'; g.setLineDash([6, 4]); g.strokeRect(552, H - 88, 360, 64); g.setLineDash([]); }
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
    document.addEventListener('keydown', tecla, true);
    const fechar = () => { el._parar(); el.remove(); if (J === el) J = null; };
    el._parar = () => { cancelAnimationFrame(raf); clearTimeout(st.tRot); document.removeEventListener('keydown', tecla, true); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } };
    el.querySelector('[data-a="x"]').onclick = fechar;
    return el;
  }


  /* ═════════ [318ª] MODELO 3D EXPLICATIVO ═════════
     "Sobre o cinematógrafo, assim como na documentação do carro tem um modelo 3D explicativo, deve ter um modelo 3D explicativo para o
     cinematógrafo (os vários tipos que tem). O 3D deles deve ser o mesmo que é usado no cenário, deste modo, deve ser bastante detalhado."
     Um Engine3D próprio monta o MESMO objeto do catálogo (mesma construção do cenário: Cinématographe projetando, como câmera no tripé e o
     projetor de 35 mm) com uma parede à frente; o filme corre de verdade (as mesmas funções do 3D: projeção, fita, carretéis, manivela) em
     câmera lenta à escolha; órbita, zoom, raio-X (caixa translúcida), nomes das peças e "ver de perto" de cada uma. */
  const PECAS3D = { lampada: 'Lâmpada e condensador', filme: 'Filme de 35 mm', garra: 'Garra (puxa um quadro)', cruz316: 'Cruz de malta', obturador: 'Obturador', lente: 'Objetiva', manivela: 'Manivela', rolo: 'Carretel / bobina de cima', recolhe: 'Bobina de baixo', saco: 'Saco de pano', ligar: 'Interruptor', lumiere: 'Caixa do Cinématographe', metros: 'Contador de metros' };
  let J3 = null;
  async function estudo3D(opc) {
    const o = opc || {}; if (J3) J3._fechar();
    estudoCss();
    const el = document.createElement('div'); el.className = 'cineE'; el.style.width = 'min(1000px,97vw)';
    el.innerHTML = '<div class="cab"><b>🧊 Cinematógrafo — modelo 3D (o mesmo do cenário)</b><button data-a="x">✕</button></div>'
      + '<div data-palco style="position:relative;width:100%;aspect-ratio:16/8.6;background:#020617;overflow:hidden;touch-action:none"><canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas><div data-rot3 style="position:absolute;inset:0;pointer-events:none"></div><div data-info style="position:absolute;left:10px;bottom:10px;max-width:50%;background:rgba(15,23,42,.88);border:1px solid #334155;border-radius:8px;padding:6px 9px;font-size:12px;line-height:1.45;display:none"></div></div>'
      + '<div class="ctl"><label>Modelo <select data-a="mod"><option value="lumiere_projetor">Cinématographe Lumière projetando (1895)</option><option value="lumiere_camera">Cinématographe como câmera, no tripé</option><option value="projetor_35mm">Projetor de 35 mm de duas bobinas</option></select></label>'
      + '<label><input type="checkbox" data-a="lig" checked> funcionando</label><label>Câmera lenta <select data-a="lento"><option value="1">tempo real</option><option value="4" selected>×1/4</option><option value="16">×1/16</option></select></label>'
      + '<label><input type="checkbox" data-a="rx"> raio-X (caixa translúcida)</label><label><input type="checkbox" data-a="nomes" checked> nomes</label><button data-a="geral">⤢ visão geral</button></div>'
      + '<div class="ctl" data-pecas></div><div class="txt" style="font-size:12px;opacity:.85">Arraste para girar, botão direito (ou do meio) para mover, roda para aproximar. É a mesma peça do cenário: o que muda aqui é só a câmera, a velocidade e a transparência.</div>';
    document.body.appendChild(el);
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cab')); } catch (e) { /* ignora */ }
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    const palco = el.querySelector('[data-palco]'), cv = palco.querySelector('canvas'), rot3 = el.querySelector('[data-rot3]'), info = el.querySelector('[data-info]');
    ['mousedown', 'auxclick'].forEach((tp) => palco.addEventListener(tp, (e) => { if (e.button === 1) e.preventDefault(); }));
    const st = { mod: o.modelo || 'lumiere_projetor', lento: 4, lig: true, rx: false, nomes: true, orb: { alvo: null, yaw: 0.9, pitch: 0.35, d: 1.4 }, alvoTo: null, dTo: null, vivo: true, E: null, obj: null, raf: 0 };
    el.querySelector('[data-a="mod"]').value = st.mod;
    J3 = el;
    const fechar = () => { st.vivo = false; cancelAnimationFrame(st.raf); try { PJ.forEach((_, id) => limpar(id)); } catch (e) { /* ignora */ } try { if (st.E) st.E.dispose(); } catch (e) { /* ignora */ } el.remove(); if (J3 === el) J3 = null; document.removeEventListener('keydown', tecla, true); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } }; document.addEventListener('keydown', tecla, true);
    el._fechar = fechar; el.querySelector('[data-a="x"]').onclick = fechar;
    if (typeof Engine3D === 'undefined') { info.style.display = 'block'; info.textContent = '3D indisponível.'; return el; }
    let base = {}; try { base = (typeof MapConfig !== 'undefined') ? await MapConfig.get() : {}; } catch (e) { base = {}; }
    const cfgE = Object.assign({}, base, { tipoChao3D: 'quadriculado30', chaoMundo3D: 'referencia', neblina3DAtiva: false, horaDoDiaManual: 17.5, renderDistance: 200, cameraZFar: 500 });
    try { st.E = new Engine3D(cv, cfgE, { eye: true }); st.E._horaAtualConfigurada = () => 17.5; await st.E._loadPromise; } catch (e) { info.style.display = 'block'; info.textContent = '3D indisponível: ' + e.message; return el; }
    if (!st.vivo) { try { st.E.dispose(); } catch (e) { /* ignora */ } return el; }
    const E = st.E, T = E.THREE;
    const montar = () => {
      const { mapa, obj } = ObjDocs._cenaDe('cinematografo', st.mod, false, null);
      obj.ligado = st.lig; const b = ROLOS.lumiere_saida || ROLOS[Object.keys(ROLOS)[0]]; if (st.mod !== 'projetor_35mm' || true) obj.rolo = Object.assign({ nome: (FILMES[b.filme] || {}).nome }, b); obj.cineFps = 16;
      mapa.walls = [{ id: 'cine3d-parede', x1: -2.5, y1: 3.2, x2: 2.5, y2: 3.2, height: 2.6, espessura: 0.12, piso: 0 }];
      try { PJ.forEach((_, id) => limpar(id)); } catch (e) { /* ignora */ }
      E.setScene(mapa); st.obj = obj; st.raiz = null;
      (E._group ? E._group.children : []).forEach((g) => { if (!st.raiz && g.userData && g.userData.objRef && g.userData.objRef.id === obj.id) st.raiz = g; });
      if (st.raiz) { const bx = new T.Box3().setFromObject(st.raiz); st.orb.alvo = bx.getCenter(new T.Vector3()); st.orb.d = Math.max(0.8, bx.getSize(new T.Vector3()).length() * 1.4); }
      raioX(); botoes();
    };
    const raioX = () => { if (!st.raiz) return; st.raiz.traverse((x) => { if (!x.isMesh || !x.material || Array.isArray(x.material)) return; const m = x.material; const mad = m.map && /madeira|ma/.test(String(m.name || '')) || (m.color && m.map && x.userData.parte == null); if (st.rx && !x.userData.mat318 && (mad || (m.map && !m.transparent))) { x.userData.mat318 = m; const c2 = m.clone(); c2.transparent = true; c2.opacity = 0.22; c2.depthWrite = false; x.material = c2; } else if (!st.rx && x.userData.mat318) { x.material.dispose(); x.material = x.userData.mat318; delete x.userData.mat318; } }); };
    const partes = () => { const L = []; if (st.raiz) st.raiz.traverse((x) => { const k = x.userData && x.userData.parte; if (k && PECAS3D[k] && !L.some((y) => y.k === k)) L.push({ k, obj: x }); }); return L; };
    const botoes = () => { const box = el.querySelector('[data-pecas]'); box.innerHTML = ''; rot3.innerHTML = ''; st.rotulos = []; partes().forEach(({ k, obj }) => { const b = document.createElement('button'); b.textContent = '🔍 ' + PECAS3D[k]; b.onclick = () => focar(k, obj); box.appendChild(b); const r = document.createElement('div'); r.textContent = PECAS3D[k]; r.style.cssText = 'position:absolute;transform:translate(-50%,-130%);background:rgba(250,204,21,.92);color:#0f172a;font:11px system-ui;padding:1px 6px;border-radius:9px;white-space:nowrap'; rot3.appendChild(r); st.rotulos.push({ r, obj }); }); };
    const focar = (k, obj) => { const bx = new T.Box3().setFromObject(obj), c = bx.getCenter(new T.Vector3()), rr = Math.max(0.03, bx.getSize(new T.Vector3()).length() / 2); st.alvoTo = c; st.dTo = Math.max(0.12, rr * 4); const R = ROTEIRO.find((x) => x.parte === k); info.style.display = 'block'; info.innerHTML = '<b>' + esc(PECAS3D[k]) + '</b>' + (R ? '<br>' + esc(R.t) : ''); if (!st.rx && /lumiere|projetor/.test(st.mod) && ['garra', 'cruz316', 'obturador', 'filme', 'lampada'].indexOf(k) >= 0) { st.rx = true; el.querySelector('[data-a="rx"]').checked = true; raioX(); } };
    el.querySelector('[data-a="geral"]').onclick = () => { if (st.raiz) { const bx = new T.Box3().setFromObject(st.raiz); st.alvoTo = bx.getCenter(new T.Vector3()); st.dTo = Math.max(0.8, bx.getSize(new T.Vector3()).length() * 1.4); } info.style.display = 'none'; };
    el.querySelector('[data-a="mod"]').onchange = (e) => { st.mod = e.target.value; montar(); };
    el.querySelector('[data-a="lig"]').onchange = (e) => { st.lig = e.target.checked; montar(); };
    el.querySelector('[data-a="lento"]').onchange = (e) => { st.lento = +e.target.value || 1; };
    el.querySelector('[data-a="rx"]').onchange = (e) => { st.rx = e.target.checked; raioX(); };
    el.querySelector('[data-a="nomes"]').onchange = (e) => { st.nomes = e.target.checked; };
    /* órbita */
    let arr = null; cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => { if (e.button === 1) e.preventDefault(); arr = { x: e.clientX, y: e.clientY, yaw: st.orb.yaw, pitch: st.orb.pitch, pan: e.button !== 0 || e.shiftKey, alvo: st.orb.alvo && st.orb.alvo.clone() }; st.alvoTo = null; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (!arr) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (arr.pan && arr.alvo) { const cam = E.camera3, dir = new T.Vector3(); cam.getWorldDirection(dir); const lat = new T.Vector3(-dir.z, 0, dir.x).normalize(), k = st.orb.d * 0.0018; st.orb.alvo.copy(arr.alvo).addScaledVector(lat, -dx * k).add(new T.Vector3(0, dy * k, 0)); } else { st.orb.yaw = arr.yaw - dx * 0.008; st.orb.pitch = Math.max(-0.3, Math.min(1.5, arr.pitch + dy * 0.006)); } });
    cv.addEventListener('pointerup', () => { arr = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); st.dTo = null; st.orb.d = Math.max(0.08, Math.min(20, st.orb.d * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); }, { passive: false });
    montar();
    let t0 = performance.now();
    const quadro = () => {
      if (!st.vivo) return; const ag = performance.now(), dt = Math.min(0.1, (ag - t0) / 1000) / st.lento; t0 = ag;
      const w = palco.clientWidth, h = palco.clientHeight; try { if (h > 0 && Math.abs(E.camera3.aspect - w / h) > 1e-3) { E.camera3.aspect = w / h; E.camera3.updateProjectionMatrix(); } } catch (e) { /* ignora */ }   /* o renderizador é COMPARTILHADO (cada janela tem o seu alvo, do tamanho do próprio canvas): aqui só a proporção da câmera */
      /* o mesmo quadro do cenário: projeção, fita, carretéis; manivela/carretéis giram pelo odGira */
      try { passo(dt, null, E); fitas(dt, E); } catch (e) { /* ignora */ }
      if (st.raiz && st.lig) st.raiz.traverse((x) => { const gi = x.userData && x.userData.odGira; if (gi) x.rotation[gi.eixo || 'y'] += (gi.vel || 1) * dt; });
      const O = st.orb; if (O.alvo) { if (st.alvoTo) O.alvo.lerp(st.alvoTo, 0.12); if (st.dTo) O.d += (st.dTo - O.d) * 0.12; const cam = E.camera3; cam.fov = 40; cam.near = Math.max(0.005, O.d * 0.02); cam.far = 400; cam.position.set(O.alvo.x + Math.sin(O.yaw) * Math.cos(O.pitch) * O.d, O.alvo.y + Math.sin(O.pitch) * O.d, O.alvo.z + Math.cos(O.yaw) * Math.cos(O.pitch) * O.d); cam.lookAt(O.alvo); cam.updateProjectionMatrix(); }
      try { E._presentFrame(); } catch (e) { /* ignora */ }
      (st.rotulos || []).forEach(({ r, obj }) => { if (!st.nomes) { r.style.display = 'none'; return; } const v = new T.Box3().setFromObject(obj).getCenter(new T.Vector3()).project(E.camera3); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) { r.style.display = 'none'; return; } r.style.display = 'block'; r.style.left = ((v.x + 1) / 2 * w) + 'px'; r.style.top = ((1 - v.y) / 2 * h) + 'px'; });
      st.raf = requestAnimationFrame(quadro);
    };
    st.raf = requestAnimationFrame(quadro);
    el._st = st; return el;
  }

  /* ═════════ DOCUMENTAÇÃO ═════════ */
  const FONTES = ['Institut Lumière — Le Cinématographe: https://www.institut-lumiere.org', 'Workers Leaving the Lumière Factory (Wikipedia): https://en.wikipedia.org/wiki/Workers_Leaving_the_Lumi%C3%A8re_Factory', 'Salon Indien du Grand Café (Wikipedia): https://en.wikipedia.org/wiki/Salon_Indien_du_Grand_Caf%C3%A9', 'Auguste and Louis Lumière (Wikipedia): https://en.wikipedia.org/wiki/Auguste_and_Louis_Lumi%C3%A8re', 'Lumière Cinématographe (Queensland Museum): https://blog.qm.qld.gov.au/2011/11/01/queensland-government-and-the-lumiere-cinematographe', 'SMPTE ST 139 — 35 mm motion-picture film (perforações e passo de 4,75 mm)'];
  const DOCS = {
    cinematografo: { r: 'Cinematógrafo: o Cinématographe dos irmãos Lumière (1895) — câmera, copiadora e projetor numa caixa de madeira de ~5 kg movida a manivela — projetando com a lanterna, como câmera no tripé, e um projetor de cinema de 35 mm de duas bobinas.', u: 'E liga/desliga: a lâmpada acende, a manivela gira e o filme é projetado DE VERDADE na parede, tela ou objeto à frente da lente (a imagem fica maior quanto mais longe; largura = distância ÷ razão de projeção, no painel). Sem rolo, só a luz branca. E no carretel tira o rolo (vem para a mão); com um rolo na mão, mire o aparelho e E para carregar (o anterior vem para a mão). Desligar e ligar de novo rebobina. Painel: carregar um rolo de fábrica, quadros por segundo da manivela (12–24) e o 🔬 modo estudo.', m: 'Filme de 35 mm de celuloide; quadro de ~18 × 24 mm com passo de 19 mm. Lumière: 1 perfuração redonda de cada lado por quadro, rolos de ~17 m (≈ 900 quadros ≈ 50 s a 16 q/s), manivela a 2 voltas/s. Projetores posteriores: 4 perfurações retangulares por quadro (padrão Edison), cruz de malta, obturador de 2–3 pás, bobinas de 300 m (≈ 11 min a 24 q/s).', faz: ['Projeta o filme do rolo na superfície à frente', 'Cone de luz, cintilação do obturador, poeira, riscos e o tremor da janela', 'Troca de rolos pela mão', 'Rolos feitos pelo 🎬 Diretor do 3D'], fontes: FONTES },
    'rolo-filme': { r: 'Rolos de filme de 35 mm: os de 17 m da Lumière ("A saída da fábrica", "A chegada do trem", "O regador regado" — cenas genéricas desenhadas pelo app), bobina de 300 m e os rolos feitos pelo 🎬 Diretor.', u: 'Objeto de mão: mire um cinematógrafo e E para carregar. No 🎬 Diretor do 3D (+ › Ferramentas › Diretor), o botão "🎞️ Rolo" renderiza o filme (até 12 s a 16 quadros/s) e põe o rolo novo na mão.', m: 'Rolo Lumière: carretel de madeira, filme enrolado com Ø ~6,4 cm (17 m × 0,15 mm de espessura). Bobina de 300 m: Ø ~25 cm de filme num carretel de 3 raios de ~30 cm. Um rolo do Diretor ocupa quadros × 19 mm de filme.', fontes: FONTES },
  };
  function docs() {
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) return false;
    Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; });
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    window.ObjDocsEstudos.cinematografo = [
      { rotulo: '⚙️ Como funciona (câmera lenta)', abrir: () => estudo({ aba: 'como' }) },
      { rotulo: '📏 Metros × segundos', abrir: () => estudo({ aba: 'metros' }) },
      { rotulo: '🧊 Modelo 3D (o do cenário)', titulo: 'Os 3 modelos do catálogo em 3D, funcionando, com raio-X, nomes e "ver de perto" de cada peça', abrir: () => estudo3D({}) },   /* [318ª] */
      { rotulo: '🎬 Os Lumière e o primeiro filme', abrir: () => estudo({ aba: 'lumiere' }) },
      { rotulo: '▶ Roteiro guiado', roteiro: true, titulo: 'O cinematógrafo aberto, funcionando: lâmpada, filme, garra, obturador, lente e a conta dos metros', abrir: (o2) => estudo({ roteiro: true, voz: !!(o2 && o2.voz) }) },
    ];
    window.ObjDocsEstudos['rolo-filme'] = [{ rotulo: '📏 Metros × segundos', abrir: () => estudo({ aba: 'metros' }) }];
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }
  window.Cinematografo = { FILMES, ROLOS, estudo, estudo3D, gerarRoloDoDiretor, roloDe, duracaoDo, quadrosDo, _PJ: PJ, desenharQuadro };
})();
