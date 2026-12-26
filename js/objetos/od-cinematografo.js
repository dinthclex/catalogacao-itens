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
 *  vem para a mão). DIRETOR: botão "🎞️ Rolo" na barra do 🎬 Diretor renderiza o filme com as opções da janela [375ª E] e põe o rolo novo na mão.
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
  /* [375ª E] "faça alguns filmes e coloque como objetos rolo de filme do catálogo […] Incluisve os filmes que já tem no campo 'Carregar rolo'":
     dez filmes novos em js/objetos/filmes-375.js; cada filme (os 4 antigos e os novos) é um objeto do catálogo e um item de "Carregar rolo" */
  Object.assign(FILMES, window.FILMES375 || {});
  /** contagem de abertura (pontas de filme dos rolos de 35 mm) */
  function contagem(g, w, h, t) { const n = Math.max(1, 8 - Math.floor(t)); g.fillStyle = '#d6d0c2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a352c'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, h * 0.38, 0, TAU); g.stroke(); g.fillStyle = 'rgba(58,53,44,.35)'; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, h * 0.38, -Math.PI / 2, -Math.PI / 2 + (t % 1) * TAU); g.fill(); g.fillStyle = '#2a261f'; g.font = 'bold ' + Math.round(h * 0.45) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2); }

  /* ═════════ ROLOS ═════════ */
  const ROLOS = {
    lumiere_saida: { filme: 'saida', metros: 17, fps: 16, perf: 'lumiere' },
    lumiere_trem: { filme: 'trem', metros: 17, fps: 16, perf: 'lumiere' },
    lumiere_regador: { filme: 'regador', metros: 17, fps: 16, perf: 'lumiere' },
    bobina_35mm: { filme: 'mar', metros: 300, fps: 24, perf: '4p', ponta: 8 },
    /* [376ª] filme virgem: o que for filmado fica nestes rolos (r.quadros cresce de um em um, até acabar o filme) */
    virgem_5m: { virgem: true, metros: 5, fps: 16, perf: 'lumiere', mod: 'virgem_5m' },
    virgem_17m: { virgem: true, metros: 17, fps: 16, perf: 'lumiere', mod: 'virgem_17m' },
    virgem_30m_cor: { virgem: true, metros: 30, fps: 24, perf: '4p', cor: true, mod: 'virgem_30m_cor' },
  };
  Object.keys(window.FILMES375 || {}).forEach((k) => { const f = FILMES[k]; ROLOS['filme_' + k] = { filme: k, metros: f.metros, fps: f.fps, perf: f.perf, ponta: f.ponta || 0, cor: !!f.cor }; });
  const NOME_VIRGEM = { virgem_5m: 'Filme virgem preto e branco, 5 m', virgem_17m: 'Filme virgem preto e branco, 17 m', virgem_30m_cor: 'Filme virgem colorido, 30 m' };
  /** quantos quadros cabem no rolo (no virgem, conta também o que ainda não foi filmado) */
  const capacidade = (r) => (r && r.virgem ? Math.round(r.metros / PASSO_LUMIERE) : quadrosDo(r));
  const quadrosDo = (r) => (r && r.quadros && r.quadros.length) ? r.quadros.length : Math.round(((r && r.metros) || 17) / PASSO_LUMIERE);
  const duracaoDo = (r) => quadrosDo(r) / ((r && r.fps) || 16);
  const roloDe = (dados) => { if (!dados) return null; if (dados.rolo && (dados.rolo.filme || dados.rolo.quadros || dados.rolo.virgem)) return dados.rolo; const b = ROLOS[dados.modelo]; return b ? Object.assign({ nome: b.virgem ? NOME_VIRGEM[b.mod] : (FILMES[b.filme] || {}).nome }, b) : null; };
  const nomeRolo = (r) => (r && (r.nome || NOME_VIRGEM[r.mod] || (FILMES[r.filme] || {}).nome)) || 'rolo';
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
    if (r.quadros && r.quadros.length) {   /* [375ª E] rolo do Diretor: a ponta também mostra os quadros (as imagens carregam e a textura é redesenhada) */
      const ch = 'tiraQ375_' + r.quadros.length + '_' + String(r.nome || '').slice(0, 40), n = 6, base = Math.floor(r.quadros.length * 0.2), qs = Array.from({ length: n }, (_, i) => Math.min(r.quadros.length - 1, base + (n - 1 - i) * 6)); let falta = false;
      const pinta = (g, w, h) => { falta = false; for (let i = 0; i < n; i++) if (quadroNaFita(g, 0, i * h / n, w, h / n, r, qs[i], r.fps || 16, '4p') === false) falta = true; };
      const m = K.textura(ch, pinta, 64, 216, { transparent: false }); if (falta && m && m.map && m.map.image && m.map.image.getContext) { let v = 0; const iv = setInterval(() => { pinta(m.map.image.getContext('2d'), 64, 216); m.map.needsUpdate = true; if (!falta || ++v > 30) clearInterval(iv); }, 200); } return m;
    }
    return K.textura('tiraReal316_' + r.filme + '_' + perf, (g, w, h) => { const n = 6, qh = h / n, fps = r.fps || 16; for (let i = 0; i < n; i++) quadroNaFita(g, 0, i * qh, w, qh, r, Math.round((3 + (r.ponta || 0)) * fps) + (n - 1 - i) * 8, fps, perf); }, 64, 216, { transparent: false });
  }
  /** carretel/bobina com filme enrolado (eixo x) — R = raio do filme, Rf = raio dos flanges */
  function carretel(P, c, R, Rf, larg, s) {
    const { K, T } = c, metal = s.madeira ? K.madeira(0x7a4b26) : K.metal(0x9aa0a6, 0.35), filme = K.plastico(0x3a2a18, 0.35);
    const anel = (Re, Ri, L) => { const sh = new T.Shape(); sh.absarc(0, 0, Re, 0, TAU, false); const hh = new T.Path(); hh.absarc(0, 0, Ri, 0, TAU, true); sh.holes.push(hh); const g = new T.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 36 }); g.translate(0, 0, -L / 2); g.rotateY(Math.PI / 2); return g; };
    if (R > 0.012) { const m = P.add(anel(R, 0.011, larg * 0.95), filme, 0, 0, 0, { solta: true }); if (m) m.userData.filmeAnel316 = { Re: R, Ri: 0.011, papel: s.papel || 'alim' }; }   /* [316ª] o filme enrolado diminui/cresce enquanto projeta */
    P.cil(0.011, 0.011, larg, 0, 0, 0, s.madeira ? K.madeira(0x5a3418) : K.metal(0x6b7280, 0.4), { rz: Math.PI / 2, seg: 16 });   /* núcleo */
    [-1, 1].forEach((k) => {
      if (s.raios) { P.add(anel(Rf, Rf * 0.86, 0.0015), metal, k * (larg / 2 + 0.001), 0, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; P.caixa(0.0015, Rf * 0.75, 0.018, k * (larg / 2 + 0.001), Math.cos(a) * Rf * 0.46, Math.sin(a) * Rf * 0.46, metal, { rx: a, semArred: true }); } P.cil(0.02, 0.02, 0.002, k * (larg / 2 + 0.001), 0, 0, metal, { rz: Math.PI / 2, seg: 18 }); }
      else P.cil(Rf, Rf, 0.0015, k * (larg / 2 + 0.001), 0, 0, metal, { rz: Math.PI / 2, seg: 32 });
    });
  }

  /* ═════════ MODELOS DO CINEMATÓGRAFO ═════════ */
  /* [376ª] as peças, as engrenagens e o caminho da luz ficam em js/objetos/cinematografo-376.js */
  /** 'projetar' ou 'filmar': o aparelho do tripé só filma; os outros dois fazem as duas coisas */
  const modoDe = (o) => { const m = o ? OD.modeloDe(o) : ''; return m === 'lumiere_camera' || (o && o.cineModo376 === 'filmar') ? 'filmar' : 'projetar'; };
  const kit = { roloDe: (o) => roloDe(o), carretel: (...a) => carretel(...a), modo: modoDe };
  const cinemaLumiere = (P, c, s) => window.Cine376.lumiere(P, c, s, kit), projetor35 = (P, c) => window.Cine376.projetor35(P, c, kit);
  CC.reg('cinematografo', { rotulo: 'Cinematógrafo (Lumière 1895 com lanterna, câmera no tripé, projetor de 35 mm)', icone: '🎞️', cat: 'eletronica', ligarSemParte: true,
    modelos: {
      lumiere_projetor: { rotulo: 'Cinématographe Lumière (1895) projetando — caixa de madeira + lanterna com lâmpada e condensador', info: 'E liga/desliga e projeta na parede/tela à frente. E no carretel de cima tira o rolo; com um rolo na mão, E carrega.', w: 0.5, d: 0.74, h: 0.42, build: (P, c) => cinemaLumiere(P, c, { lanterna: true }) },
      lumiere_camera: { rotulo: 'Cinématographe Lumière como câmera, no tripé (filmagem)', w: 0.8, d: 0.8, h: 1.35, build: (P, c) => cinemaLumiere(P, c, { camera: true }) },
      projetor_35mm: { rotulo: 'Projetor de cinema 35 mm de duas bobinas (300 m), no pedestal', w: 0.5, d: 0.86, h: 1.75, build: (P, c) => projetor35(P, c) },
    },
    painelExtra: (obj) => painelCinema(obj),
    wireExtra: (panel, obj, ctx, salvar) => ligarPainel(panel, obj, salvar),
  });
  CC.ligavel('cinematografo', ['ligar e projetar (girar a manivela)', 'parar a projeção']);

  /* ═════════ [375ª E] JANELA PROPRIEDADES ═════════ */
  /** rolos feitos no Diretor (Editor de vídeo) e guardados para usar em qualquer mapa */
  let MEUS = []; const lerMeus = async () => { try { MEUS = (await DB.getSetting('rolosCinema375')) || []; } catch (e) { MEUS = MEUS || []; } return MEUS; };
  const gravarMeus = async () => { try { await DB.setSetting('rolosCinema375', MEUS); } catch (e) { toast('Não consegui guardar o rolo: ' + e.message, 'error'); } };
  const rolosDoCenario = () => { const V = window.View3D, m = (V && V._container && V._container.isConnected && V._map) || (window.MapView && MapView._map) || (V && V._map); return ((m && m.objects) || []).filter((x) => x && x.tipo === 'rolo-filme' && roloDe(x)); };
  const resumoRolo = (r) => (r.virgem ? ((r.quadros || []).length ? 'filmado ' + fmtT(duracaoDo(r)) + ' de ' + fmtT(capacidade(r) / (r.fps || 16)) : 'virgem, cabem ' + fmtT(duracaoDo(r)) + ' a ' + (r.fps || 16) + ' q/s') : fmtT(duracaoDo(r))) + (r.metros ? ', ' + (+r.metros).toFixed(1).replace('.', ',') + ' m' : '');
  /** cópia que vai para o aparelho; rolo virgem ganha número próprio e lembra de qual objeto do cenário veio (o que for filmado volta para ele) */
  const novoNoAparelho = (r, origem) => { const n = JSON.parse(JSON.stringify(r)); if (n.virgem) { n.uid = n.uid || 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); if (origem) n.origem376 = origem; else delete n.origem376; } return n; };
  function opcoesRolo(atual) {
    const ch = (r) => [r.filme || r.mod || '', nomeRolo(r), (r.quadros || []).length].join('|'), at = atual ? ch(atual) : ''; let marcado = false;
    const op = (v, r, rot) => { const s = !marcado && at && ch(r) === at; if (s) marcado = true; return '<option value="' + esc(v) + '"' + (s ? ' selected' : '') + '>' + esc(rot || nomeRolo(r)) + ' (' + resumoRolo(r) + ')</option>'; };
    const cen = rolosDoCenario().map((x) => op('cena:' + x.id, roloDe(x), (x.nome && !/^rolo/i.test(x.nome) ? x.nome + ': ' : '') + nomeRolo(roloDe(x)))).join(''), meus = MEUS.map((r, i) => op('meu:' + i, r)).join(''), fab = Object.keys(ROLOS).filter((k) => !ROLOS[k].virgem).map((k) => op(k, Object.assign({ nome: FILMES[ROLOS[k].filme].nome }, ROLOS[k]))).join(''), vir = Object.keys(ROLOS).filter((k) => ROLOS[k].virgem).map((k) => op(k, Object.assign({ nome: NOME_VIRGEM[k] }, ROLOS[k]))).join('');
    return (atual ? (marcado ? '' : '<option value="" selected>No aparelho: ' + esc(nomeRolo(atual)) + ' (' + resumoRolo(atual) + ')</option>') : '<option value="" selected>(sem rolo)</option>') + (cen ? '<optgroup label="Rolos colocados no cenário">' + cen + '</optgroup>' : '') + (meus ? '<optgroup label="Meus rolos (Editor de vídeo)">' + meus + '</optgroup>' : '') + '<optgroup label="Filme virgem (para filmar)">' + vir + '</optgroup><optgroup label="Filmes do catálogo">' + fab + '</optgroup>' + (atual ? '<option value="_tirar">Tirar o rolo do aparelho</option>' : '');
  }
  const campo = (rot, dentro, dica) => '<label class="map-panel-field"' + (dica ? ' title="' + esc(dica) + '"' : '') + '><span>' + rot + '</span>' + dentro + '</label>';
  const sel = (id, v, ops) => '<select id="' + id + '">' + ops.map(([k, t]) => '<option value="' + k + '"' + (String(v) === String(k) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
  const noAparelho = (r, fps) => (r ? 'No aparelho: <b>' + esc(nomeRolo(r)) + '</b> — ' + quadrosDo(r) + ' quadros = ' + fmtT(duracaoDo(Object.assign({}, r, { fps }))) + ' a ' + fps + ' q/s' : 'Sem rolo: só a luz branca.');
  function painelCinema(obj) {
    const r = roloDe(obj && obj.rolo ? obj : null), fps = +obj.cineFps || (r && r.fps) || 16, soCam = OD.modeloDe(obj) === 'lumiere_camera', camera = modoDe(obj) === 'filmar', an = obj.cineAnteparo375 || 'auto';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🎞️ Rolo e projeção</div>'
      + '<div id="cin-tem" style="font-size:12px;margin-bottom:4px">' + noAparelho(r, fps) + '</div>'
      + (soCam ? '' : campo('Função', sel('cin-modo', camera ? 'filmar' : 'projetar', [['projetar', 'Projetar o filme'], ['filmar', 'Filmar o que está na frente']]), 'No 3D: mire a objetiva e aperte E para trocar.'))
      + campo('Carregar rolo', '<select id="cin-rolo">' + opcoesRolo(r) + '</select>', 'Os rolos colocados no cenário, os feitos no Editor de vídeo e os filmes do catálogo. O rolo do cenário continua no lugar (é carregada uma cópia).')
      + campo('Quadros por segundo', sel('cin-fps', fps, [1, 3, 8, 12, 14, 16, 18, 20, 24].map((v) => [v, v + (v <= 6 ? ' (câmera lenta: ver o mecanismo)' : ' (manivela a ' + (v / 8).toFixed(2).replace('.', ',').replace(/,?0+$/, '') + ' voltas/s)')])), 'A manivela, os carretéis, a garra e o obturador seguem esta velocidade.')
      + (camera ? campo('Objetiva', sel('cin-obj', +obj.cineRazao || 2, [[2, '50 mm (a dos Lumière, 28° de largura)'], [1.4, '35 mm (39°)'], [1, '25 mm (53°)'], [0.72, '18 mm (70°)']]), 'Quanto menor o número, mais cena cabe no quadro')
        + campo('Tamanho das fotos', sel('cin-qua', obj.cineQualidade375 || 'auto', [['auto', 'Automático (conforme a placa de vídeo)'], ['baixa', '192 × 144'], ['media', '256 × 192'], ['alta', '384 × 288 (mapa mais pesado)']]))
        + '<label class="map-panel-field" title="Perto do aparelho, um quadro no canto mostra o que a objetiva vê"><span>Mostrar o visor na tela</span><input type="checkbox" id="cin-vis"' + (obj.cineVisorTela376 === false ? '' : ' checked') + '></label>'
        + '<div style="font-size:11px;opacity:.75">Com um filme virgem no carretel, E começa e para a filmagem. Cada quadro é uma foto da cena vista pela objetiva e fica guardada no rolo.</div>' : ''
        + campo('Onde a imagem aparece', sel('cin-ant', an, [['auto', 'Na superfície à frente; sem superfície, no ar'], ['superficie', 'Só batendo no anteparo'], ['ar', 'Sempre no ar']]), 'Anteparo = parede, tela, porta, móvel ou chão que esteja na frente da objetiva (até 25 m).')
        + '<label class="map-panel-field" title="Ligado: a imagem estica e entorta conforme o ângulo da superfície, dobra nos cantos e segue pelo que estiver na frente. Desligado: retângulo reto na superfície do centro."><span>Esticar conforme a superfície</span><input type="checkbox" id="cin-est"' + (obj.cineEsticar375 === false ? '' : ' checked') + (an === 'ar' ? ' disabled' : '') + '></label>'
        + campo('Distância no ar (m)', '<input type="number" id="cin-dar" min="0.4" max="25" step="0.1" value="' + (+obj.cineDistAr375 || 4) + '"' + (an === 'superficie' ? ' disabled' : '') + '>', 'Usada quando não há superfície à frente')
        + campo('Razão de projeção', '<input type="number" id="cin-razao" min="0.8" max="6" step="0.1" value="' + (+obj.cineRazao || 2) + '">', 'Largura da imagem = distância ÷ razão')
        + campo('Brilho da imagem', '<input type="range" id="cin-bri" min="0.2" max="2" step="0.05" value="' + (+obj.cineBrilho375 || 1) + '">')
        + '<label class="map-panel-field"><span>Facho de luz visível</span><input type="checkbox" id="cin-fac"' + (obj.cineFacho375 === false ? '' : ' checked') + '></label>'
        + '<label class="map-panel-field" title="Desligado: quando o filme acaba, é preciso rebobinar (E no aparelho)"><span>Ao acabar, rebobinar e recomeçar sozinho</span><input type="checkbox" id="cin-rep"' + (obj.cineRepetir375 === true ? ' checked' : '') + '></label>'
        + campo('Qualidade da imagem', sel('cin-qua', obj.cineQualidade375 || 'auto', [['auto', 'Automática (conforme a placa de vídeo)'], ['baixa', 'Baixa: 256 × 192, 12 trocas/s'], ['media', 'Média: 384 × 288, 24 trocas/s'], ['alta', 'Alta: 640 × 480, 24 trocas/s']]), 'A velocidade do filme não muda: em qualidade baixa alguns quadros são pulados')
        + '<div id="cin-med" style="font-size:11px;opacity:.8"></div>')
      + '<button type="button" class="btn secondary sm" id="cin-reb" style="margin-top:6px;margin-right:6px">⏪ Rebobinar</button><button type="button" class="btn secondary sm" id="cin-estudo" style="margin-top:6px">🔬 Como funciona (modo estudo)</button></div>';
  }
  function ligarPainel(panel, obj, salvar) {
    const q = (i) => panel.querySelector('#' + i), num = (i, k, a, b, p) => { const e = q(i); if (e) e.addEventListener('change', () => salvar({ [k]: Math.max(a, Math.min(b, +e.value || p)) })); }, chk = (i, k) => { const e = q(i); if (e) e.addEventListener('change', () => salvar({ [k]: e.checked })); };
    const s = q('cin-rolo'), rever = () => { const r = roloDe(obj.rolo ? obj : null), t = q('cin-tem'), f0 = q('cin-fps'), fps = +obj.cineFps || (r && r.fps) || 16; if (s) s.innerHTML = opcoesRolo(r); if (t) t.innerHTML = noAparelho(r, fps); if (f0) f0.value = fps; }, carregar = () => { const v = s.value; if (!v) return; if (v === '_tirar') { obj.rolo = null; salvar({ rolo: null }); setTimeout(rever, 80); return; } let r = null; if (v.indexOf('cena:') === 0) { const x = rolosDoCenario().find((y) => String(y.id) === v.slice(5)); r = x && roloDe(x); } else if (v.indexOf('meu:') === 0) r = MEUS[+v.slice(4)]; else { const b = ROLOS[v]; r = b && Object.assign({ nome: b.virgem ? NOME_VIRGEM[v] : FILMES[b.filme].nome }, b); } if (!r) { toast('Esse rolo não está mais no cenário.', 'warn'); return; } { const patch = { rolo: novoNoAparelho(r, v.indexOf('cena:') === 0 ? v.slice(5) : null), cineFps: null }; Object.assign(obj, patch); salvar(patch); setTimeout(rever, 80); } toast('🎞️ Trocando para "' + nomeRolo(r) + '"' + (obj.ligado ? '…' : ' — E no aparelho liga a projeção.')); };
    if (s) { s.addEventListener('change', carregar); lerMeus().then((L) => { if (L.length && s.isConnected && !s.querySelector('[value^="meu:"]')) s.innerHTML = opcoesRolo(roloDe(obj.rolo ? obj : null)); }); s.addEventListener('pointerdown', () => { const n = rolosDoCenario().length; if (n !== s._n375) { s._n375 = n; s.innerHTML = opcoesRolo(roloDe(obj.rolo ? obj : null)); } }); s._n375 = rolosDoCenario().length; }
    const f = q('cin-fps'); if (f) f.addEventListener('change', () => { obj.cineFps = +f.value; salvar({ cineFps: +f.value }); setTimeout(() => { const t = q('cin-tem'); if (t) t.innerHTML = noAparelho(roloDe(obj.rolo ? obj : null), +f.value); }, 80); }); num('cin-razao', 'cineRazao', 0.8, 6, 2); num('cin-dar', 'cineDistAr375', 0.4, 25, 4); num('cin-bri', 'cineBrilho375', 0.2, 2, 1); chk('cin-est', 'cineEsticar375'); chk('cin-fac', 'cineFacho375'); chk('cin-rep', 'cineRepetir375');
    const a = q('cin-ant'); if (a) a.addEventListener('change', () => { const e = q('cin-est'), d = q('cin-dar'); if (e) e.disabled = a.value === 'ar'; if (d) d.disabled = a.value === 'superficie'; salvar({ cineAnteparo375: a.value }); }); const u = q('cin-qua'); if (u) u.addEventListener('change', () => salvar({ cineQualidade375: u.value === 'auto' ? null : u.value }));
    chk('cin-vis', 'cineVisorTela376'); { const m0 = q('cin-modo'); if (m0) m0.addEventListener('change', () => { salvar({ cineModo376: m0.value === 'filmar' ? 'filmar' : null, ligado: false }); }); const ob = q('cin-obj'); if (ob) ob.addEventListener('change', () => salvar({ cineRazao: +ob.value })); }
    const rb = q('cin-reb'); if (rb) rb.addEventListener('click', () => { if (window.Cinema375 && Cinema375.rebobinar(obj)) return; const r = roloDe(obj.rolo ? obj : null); if (r && r.pos > 0) { r.pos = 0; salvar({ rolo: r }); toast('⏪ Filme rebobinado.'); } else toast('O filme já está no começo.'); });
    const e = q('cin-estudo'); if (e) e.addEventListener('click', () => (window.Cinematografo ? Cinematografo.estudo : estudo)({ obj }));   /* [378ª] "Já há um modo estudo, aprimore-o": abre a janela de 18 abas (cinema-estudo-378.js) */
    const m = q('cin-med'); if (m) { const iv = setInterval(() => { if (!m.isConnected) { clearInterval(iv); return; } const M = window.Cinema375 && Cinema375.medida(obj.id), n2 = (v) => v.toFixed(2).replace('.', ','); m.textContent = !obj.ligado ? 'Desligado: E no aparelho (no 3D) liga a projeção.' : !M ? 'A medida da imagem aparece com o Ver em 3D aberto.' : M.onde === 'nada' ? 'Nenhum anteparo à frente da objetiva (até 25 m): a imagem não aparece.' : 'Imagem de ' + n2(M.larg) + ' × ' + n2(M.alt) + ' m a ' + n2(M.dist) + ' m, ' + (M.onde === 'ar' ? 'no ar (sem superfície à frente).' : 'na superfície à frente.'); }, 600); }
  }

  /* ═════════ ROLOS DE FILME (itens de mão) ═════════ */
  function rolo(P, c, s) {
    const { K } = c, r = s.dados || roloDe(c.obj) || {}, grande = s.grande;
    P.sub(0, s.Rf, 0, {}, (Q) => carretel(Q, c, s.R, s.Rf, 0.036, { madeira: !grande, raios: grande }));
    P.caixa(0.036, 0.0015, 0.12, 0, 0.0008, s.Rf + 0.05, tiraReal(K, r, grande ? '4p' : 'lumiere'), { semArred: true });   /* ponta solta do filme — [316ª] com os quadros do próprio filme */
    if (s.lata) { P.cil(s.Rf + 0.01, s.Rf + 0.01, 0.045, 0, 0.0225, -s.Rf * 2.3, K.metal(0x9ca3af, 0.35), { seg: 36 }); P.cil(s.Rf + 0.012, s.Rf + 0.012, 0.004, 0, 0.047, -s.Rf * 2.3, K.textura('lata314_' + (r.filme || 'x'), (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold ' + Math.round(h * 0.09) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(String(nomeRolo(r)).slice(0, 24), w / 2, h * 0.5); }, 256, 256), { seg: 36 }); }
  }
  /** [376ª] rolo para filmar: carretel, ponta com os quadros (se já foi filmado) e a etiqueta que diz o quanto já foi usado */
  function roloVirgem(P, c, b) {
    const { K } = c, r = roloDe(c.obj && c.obj.rolo ? c.obj : null) || b, n = (r.quadros || []).length, cap = capacidade(r), Rf = 0.045;
    rolo(P, c, { R: Math.min(0.041, Math.sqrt(0.011 * 0.011 + r.metros * 0.00015 / Math.PI)), Rf, dados: n ? Object.assign({}, r, { virgem: false }) : r });
    P.cil(0.024, 0.024, 0.0008, 0.0212, Rf, 0, K.textura('etqV376_' + r.metros + (r.cor ? 'c' : 'p') + (n ? 'f' + Math.round(n / cap * 100) : 'v'), (g, w, h) => { g.fillStyle = n ? '#b91c1c' : r.cor ? '#facc15' : '#f1f5f9'; g.fillRect(0, 0, w, h); g.fillStyle = n ? '#fff' : '#111827'; g.textAlign = 'center'; g.font = 'bold 24px sans-serif'; g.fillText(n ? 'FILMADO' : 'VIRGEM', w / 2, h * 0.42); g.font = '20px sans-serif'; g.fillText(n ? Math.round(n / cap * 100) + '%' : r.metros + ' m', w / 2, h * 0.62); }, 128, 128, { transparent: false }), { rz: Math.PI / 2, seg: 24 });
  }
  CC.reg('rolo-filme', { rotulo: 'Rolo de filme de 35 mm (14 filmes prontos, 3 virgens para filmar e os feitos no Editor de vídeo)', icone: '🎞️', cat: 'eletronica', mao: true, nomeMao: 'o rolo de filme',
    modelos: {
      lumiere_saida: { rotulo: 'Rolo Lumière de 17 m — "A saída da fábrica" (1 perfuração redonda por lado/quadro)', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.032, Rf: 0.045, dados: roloDe({ modelo: 'lumiere_saida' }) }) },
      lumiere_trem: { rotulo: 'Rolo Lumière de 17 m — "A chegada do trem"', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.032, Rf: 0.045, dados: roloDe({ modelo: 'lumiere_trem' }) }) },
      lumiere_regador: { rotulo: 'Rolo Lumière de 17 m — "O regador regado"', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.032, Rf: 0.045, dados: roloDe({ modelo: 'lumiere_regador' }) }) },
      ...Object.fromEntries(Object.keys(window.FILMES375 || {}).map((k) => { const f = FILMES[k], id = 'filme_' + k; return [id, { rotulo: 'Rolo de ' + String(f.metros).replace('.', ',') + ' m — "' + f.nome + '" (' + f.ano + ', ' + f.seg + ' s a ' + f.fps + ' q/s' + (f.cor ? ', em cores' : '') + ')', info: f.sobre, w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.018 + 0.014 * Math.min(1, f.metros / 17), Rf: 0.045, dados: roloDe({ modelo: id }) }) }]; })),
      bobina_35mm: { rotulo: 'Bobina de 35 mm com 300 m (4 perfurações por quadro, ~11 min a 24 q/s) e lata', w: 0.32, d: 0.9, h: 0.3, build: (P, c) => rolo(P, c, { R: 0.122, Rf: 0.15, grande: true, lata: true, dados: roloDe({ modelo: 'bobina_35mm' }) }) },
      ...Object.fromEntries(Object.keys(NOME_VIRGEM).map((k) => { const b = ROLOS[k], cab = Math.round(b.metros / PASSO_LUMIERE); return [k, { rotulo: NOME_VIRGEM[k] + ' (' + cab + ' quadros, ' + fmtT(cab / b.fps) + ' a ' + b.fps + ' q/s) para filmar', info: 'Leve na mão até um cinematógrafo e E para carregar. O que for filmado fica gravado neste rolo.', w: 0.06, d: 0.22, h: 0.09, build: (P, c) => roloVirgem(P, c, b) }]; })),
      diretor: { rotulo: 'Rolo feito pelo 🎬 Diretor (quadros renderizados do filme do cenário)', w: 0.04, d: 0.22, h: 0.09, build: (P, c) => rolo(P, c, { R: 0.028, Rf: 0.045 }) },
    },
    painelExtra: (obj) => { const r = roloDe(obj); return r && r.virgem ? '<div class="map-panel-section"><div class="map-panel-section-title">🎞️ Rolo para filmar</div><div style="font-size:12px">' + esc(nomeRolo(r)) + ': ' + resumoRolo(r) + '.</div></div>' : r ? '<div class="map-panel-section"><div class="map-panel-section-title">🎞️ Rolo</div><div style="font-size:12px">' + esc(nomeRolo(r)) + ' — ' + quadrosDo(r) + ' quadros, ' + fmtT(duracaoDo(r)) + ' a ' + (r.fps || 16) + ' q/s' + (r.metros ? ', ' + (+r.metros).toFixed(1).replace('.', ',') + ' m de filme' : '') + '</div></div>' : ''; },
  });

  /* ═════════ PROJEÇÃO DE VERDADE NO 3D ═════════ */
  /* [375ª E] a projeção, a fita, os giros e a troca do rolo passaram para js/objetos/cinema-375.js (window.Cinema375); aqui ficam os desenhos dos quadros */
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
    else if (r.virgem) { g.fillStyle = '#efe9da'; g.fillRect(-4, -4, W + 8, H + 8); }   /* filme sem imagem: só luz */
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
  const limpar = (id) => { if (window.Cinema375) Cinema375.limpar(id); };
  /* ═════════ [316ª] A FITA DE VERDADE ═════════
     Pedido: "os rolos de filme devem ter o filme verdadeiramente e ao projetar eles devem passar (a fita deve correr, andar na frente da
     lâmpada, verdadeiramente passando os quadros gravados nela)". Cada cinematógrafo com rolo ganha uma FITA 3D (35 mm de largura) que sai da
     bobina de cima, passa pela JANELA (entre a lâmpada/condensador e a objetiva) e vai para o saco (Lumière) ou para a bobina de baixo (35 mm).
     A textura da fita é uma tira com os QUADROS DO PRÓPRIO FILME (o mesmo desenho que é projetado), com as perfurações (1 redonda por lado no
     Lumière; 4 retangulares no 35 mm) e o passo de 19 mm. Ligado, a fita anda pelo MOVIMENTO INTERMITENTE: em 1/4 do tempo de cada quadro a
     garra (ou a cruz de malta) puxa um quadro e o obturador tapa a luz; nos outros 3/4 o quadro fica parado na janela — e é exatamente o
     quadro projetado na parede. O filme enrolado na bobina de cima diminui e o da de baixo cresce (área da coroa ∝ comprimento). */
  /** desenha o quadro q do rolo r num retângulo (x, y, w, h) do canvas da fita */
  const tmpQ = document.createElement('canvas'); tmpQ.width = 128; tmpQ.height = 96; const tmpG = tmpQ.getContext('2d');
  function quadroNaFita(g, x, y, w, h, r, q, fps, perf) {
    g.fillStyle = '#d9cfb8'; g.fillRect(x, y, w, h);   /* base do filme (positivo, translúcida) */
    const ix = x + w * 0.14, iw = w * 0.72, iy = y + h * 0.06, ih = h * 0.88, furos = () => {
      g.fillStyle = '#1b140c'; g.fillRect(x, y + h - 1, w, 1); g.fillStyle = '#120d07';
      if (perf === 'lumiere') [0.07, 0.93].forEach((fx) => { g.beginPath(); g.arc(x + w * fx, y + h / 2, w * 0.035, 0, TAU); g.fill(); });
      else for (let k = 0; k < 4; k++) [0.07, 0.93].forEach((fx) => g.fillRect(x + w * fx - w * 0.028, y + (k + 0.28) * h / 4, w * 0.056, h / 4 * 0.45));
    };
    let ok = false;
    if (r.virgem && !(r.quadros && r.quadros[q])) { g.fillStyle = r.cor ? '#7d6a5c' : '#8f8b84'; g.fillRect(x, y, w, h); g.fillStyle = r.cor ? '#8a7566' : '#a09c94'; g.fillRect(ix, iy, iw, ih); furos(); return true; }   /* [376ª] trecho ainda não filmado: só a emulsão */
    try {
      if (r.quadros && r.quadros.length) { const im = FT_IMG.get(r.quadros[q % r.quadros.length]); if (im && im.complete && im.naturalWidth) { tmpG.drawImage(im, 0, 0, 128, 96); ok = true; } else carregarImg(r.quadros[q % r.quadros.length]); }
      else if (r.ponta && q / fps < r.ponta) { contagem(tmpG, 128, 96, q / fps); ok = true; }
      else { (FILMES[r.filme] || FILMES.saida).desenhar(tmpG, 128, 96, q / fps - (r.ponta || 0)); ok = true; }
    } catch (e) { ok = false; }
    if (ok) { g.save(); if (!r.cor) try { g.filter = 'sepia(0.85) contrast(1.05)'; } catch (e) { /* sem filtro */ } g.drawImage(tmpQ, ix, iy, iw, ih); g.restore(); } else { g.fillStyle = '#6b604d'; g.fillRect(ix, iy, iw, ih); }
    furos();
    return ok || !(r.quadros && r.quadros.length);   /* [375ª E] imagem do rolo do Diretor ainda carregando: tenta de novo no próximo quadro */
  }
  const FT_IMG = new Map(); function carregarImg(url) { if (FT_IMG.has(url)) return; const im = new Image(); im.src = url; FT_IMG.set(url, im); if (FT_IMG.size > 300) FT_IMG.delete(FT_IMG.keys().next().value); }
  /* ═════════ TROCAR O ROLO (mão) ═════════ */
  const modeloDoRolo = (r) => (r.virgem && ROLOS[r.mod] ? r.mod : r.quadros ? 'diretor' : (Object.keys(ROLOS).find((k) => ROLOS[k].filme === r.filme && ROLOS[k].metros === r.metros) || 'diretor'));
  function gravarObj(o, patch) { if (CC.gravarObj) CC.gravarObj(o, patch); else Object.assign(o, patch); }
  (function ganchos() {
    const I = window.Interacao, M = window.MaoItens;
    if (!I || !I.registrar || !M || !M.registrarAlvos) { setTimeout(ganchos, 600); return; }
    if (I._cine314) return; I._cine314 = true;
    I.registrar({ id: 'cinema-rolo-314', prioridade: 35, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'cinematografo' || m.dist > 2.5 || (m.parte !== 'rolo' && m.parte !== 'recolhe') || M.segurando()) return null;
      const r = roloDe(o.rolo ? o : null); if (!r) return { rotulo: 'carretel vazio (traga um rolo de filme na mão)', executar: () => toast('🎞️ O carretel está vazio: pegue um rolo de filme (E) e mire o cinematógrafo.') };
      return { rotulo: 'tirar o rolo "' + nomeRolo(r) + '"', executar: () => {
        const V = window.View3D; const modelo = modeloDoRolo(r); delete r.origem376;
        gravarObj(o, { rolo: null, ligado: false }); limpar(o.id);
        M.segurar(V, 'rolo-filme', { modelo, rolo: r, nome: 'Rolo — ' + nomeRolo(r) });
      } };
    } });
    /* [376ª] rebobinar, filmar e trocar a função do aparelho pela tecla E */
    I.registrar({ id: 'cinema-376', prioridade: 34, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'cinematografo' || m.dist > 2.8 || m.parte === 'rolo' && !roloDe(o.rolo ? o : null)) return null; const r = roloDe(o.rolo ? o : null), filma = modoDe(o) === 'filmar', X = window.Cinema375, e = X && X.estado(o.id), M = e && e.mov, segura = M_ => M_ && M_.segurando && M_.segurando(); if (segura(window.MaoItens)) return null;
      const reb = { rotulo: 'rebobinar o filme', executar: () => { if (!X.rebobinar(o)) toast('O filme já está no começo.'); } };
      if (M && M.reb) return { rotulo: 'parar de rebobinar', executar: () => X.rebobinar(o) };
      if (m.parte === 'lente' && OD.modeloDe(o) !== 'lumiere_camera') return { rotulo: filma ? 'usar para projetar (acender a lâmpada)' : 'usar para filmar (apagar a lâmpada)', executar: () => { gravarObj(o, { cineModo376: filma ? null : 'filmar', ligado: false }); toast(filma ? '🎞️ Agora o aparelho projeta.' : '🎥 Agora o aparelho filma o que estiver na frente da objetiva. Use um filme virgem.'); } };
      if (r && M && M.fim && !filma) return reb;
      if (m.parte === 'manivela' && !o.ligado && r && M && M.q >= 1) return reb;
      if (filma) {
        if (o.ligado) return { rotulo: 'parar de filmar', executar: () => gravarObj(o, { ligado: false }) };
        if (!r || !r.virgem) return { rotulo: r ? 'trocar por um filme virgem de 17 m' : 'pôr um filme virgem de 17 m', executar: () => { gravarObj(o, { rolo: novoNoAparelho(Object.assign({ nome: NOME_VIRGEM.virgem_17m }, ROLOS.virgem_17m)), cineFps: null }); toast('🎞️ Filme virgem no aparelho: E começa a filmar.' + (r ? ' O rolo "' + nomeRolo(r) + '" foi para a sua mão.' : '')); if (r) setTimeout(() => { try { M_.segurar(window.View3D, 'rolo-filme', { modelo: modeloDoRolo(r), rolo: r, nome: 'Rolo — ' + nomeRolo(r) }); } catch (e2) { /* ignora */ } }, 60); } };
        if ((r.quadros || []).length >= capacidade(r)) return M && M.q >= 1 ? reb : { rotulo: 'filme todo usado (tire o rolo ou use um projetor)', executar: () => toast('🎞️ Este rolo já foi todo filmado. Mire o carretel e aperte E para tirá-lo; depois carregue num projetor.') };
        return { rotulo: (r.quadros || []).length ? 'continuar a filmar' : 'filmar (girar a manivela)', executar: () => gravarObj(o, { ligado: true }) };
      }
      if (m.parte === 'manivela') return { rotulo: o.ligado ? 'parar a manivela' : 'girar a manivela (projetar)', executar: () => gravarObj(o, { ligado: !o.ligado }) };
      return null;
    } }); const M_ = M;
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
          gravarObj(o, { rolo: novoNoAparelho(novo) }); limpar(o.id);
          toast('🎞️ Rolo "' + nomeRolo(novo) + '" carregado' + (antigo ? ' — o anterior veio para a mão' : '') + '. E no aparelho liga a projeção.');
          if (antigo) setTimeout(() => { try { M.segurar(view, 'rolo-filme', { modelo: modeloDoRolo(antigo), rolo: antigo, nome: 'Rolo — ' + nomeRolo(antigo) }); } catch (e) { /* ignora */ } }, 60);
        } });
      });
      return out;
    });
  })();

  /* ═════════ O DIRETOR PRODUZ ROLOS ═════════ */
  /* [375ª E] "O rolo que pode ser gerado no 'Editor de vídeo' deve poder ser utilizável no Cinematógrafo, com as devidas adaptações para
     desempenho (resolução, taxa de quadros etc)": o botão 🎞️ Rolo abre as opções (resolução, quadros/s, trecho, qualidade), com o tamanho
     estimado; o rolo vem para a mão e/ou fica guardado em "Meus rolos" (campo "Carregar rolo", em qualquer mapa). */
  async function gerarRoloDoDiretor(botao, opc) {
    const C = window.CinemaTour, CD = window.CinemaDiretor, V = window.View3D, o = Object.assign({ w: 192, h: 144, fps: 16, ini: 0, seg: 12, q: 0.62, mao: true, guardar: true }, opc || {});
    if (!C || !CD || !CD.renderMini || !V || !V._engine) { toast('Abra o 3D e o 🎬 Diretor para fazer um rolo.', 'warn'); return null; }
    const F = C.filmeAtual && C.filmeAtual(); const T = F ? C.duracao(F) : 0;
    if (!T) { toast('O filme do Diretor está vazio: acrescente tomadas primeiro.', 'warn'); return null; }
    const fps = o.fps, dur = Math.min(Math.max(0.5, T - o.ini), o.seg), n = Math.max(1, Math.round(dur * fps)), W = o.w, H = o.h, quadros = []; let bytes = 0;
    const rot0 = botao ? botao.textContent : '';
    for (let i = 0; i < n; i++) {
      if (o.parar && o.parar()) break; const p = C.poseFilme(F, o.ini + i / fps); if (!p) break;
      const cv = CD.renderMini(p, W, H); if (!cv) break;
      try { if (p.over && C.desenharOver) C.desenharOver(cv.getContext('2d'), W, H, p.over, false); } catch (e) { /* ignora */ }
      const u = cv.toDataURL('image/jpeg', o.q); bytes += u.length; quadros.push(u);
      if (botao) botao.textContent = '🎞️ ' + Math.round((i + 1) / n * 100) + '%'; if (o.prog) o.prog(i + 1, n, bytes);
      if (i % 2 === 1) await new Promise((r) => requestAnimationFrame(() => r()));
    }
    if (botao) botao.textContent = rot0;
    if (!quadros.length) { toast('Não consegui renderizar os quadros (o 3D está aberto?).', 'error'); return null; }
    const nome = o.nome || (F.nome || 'Filme do Diretor') + ' — ' + new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const rolo_ = { filme: 'diretor', nome, fps, quadros, metros: +(quadros.length * PASSO_4P).toFixed(2), cor: true, perf: '4p' };
    if (o.guardar) { await lerMeus(); MEUS.unshift(rolo_); if (MEUS.length > 12) MEUS.length = 12; await gravarMeus(); }
    const ok = o.mao && window.MaoItens && MaoItens.segurar(V, 'rolo-filme', { modelo: 'diretor', rolo: rolo_, nome: 'Rolo — ' + nome });
    toast('🎞️ Rolo pronto: ' + quadros.length + ' quadros, ' + rolo_.metros.toFixed(2).replace('.', ',') + ' m, ' + Math.round(bytes / 1024) + ' KB.' + (ok ? ' Está na mão: E deixa no cenário; mirando um cinematógrafo, E carrega.' : '') + (o.guardar ? ' Também está em "Carregar rolo" › Meus rolos.' : ''));
    return rolo_;
  }
  const RES375 = [['128x96', '128 × 96 (muito leve)'], ['192x144', '192 × 144 (recomendada)'], ['256x192', '256 × 192'], ['320x240', '320 × 240 (mais pesada)']];
  function dialogoRolo() {
    const C = window.CinemaTour, F = C && C.filmeAtual && C.filmeAtual(), T = F ? C.duracao(F) : 0; if (!T) { toast('O filme do Diretor está vazio: acrescente tomadas primeiro.', 'warn'); return; }
    const a = document.getElementById('rolo375'); if (a) a.remove(); let P = {}; try { P = JSON.parse(localStorage.getItem('rolo375') || '{}'); } catch (e) { P = {}; }
    const el = document.createElement('div'); el.id = 'rolo375'; el.className = 'cineE'; el.style.width = 'min(440px,94vw)'; estudoCss(); const L = (r, c) => '<label style="display:flex;justify-content:space-between;gap:10px;align-items:center;margin:6px 0"><span>' + r + '</span>' + c + '</label>', S = (k, v, ops) => '<select data-k="' + k + '">' + ops.map(([x, t]) => '<option value="' + x + '"' + (String(v) === String(x) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
    el.innerHTML = '<div class="cab"><b>🎞️ Fazer um rolo para o Cinematógrafo</b><button data-x>✕</button></div><div style="padding:10px 14px">'
      + L('Nome', '<input data-k="nome" style="flex:1;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:4px 6px" value="' + esc(F.nome || 'Filme do Diretor') + '">') + L('Resolução', S('res', P.res || '192x144', RES375)) + L('Quadros por segundo', S('fps', P.fps || 16, [[8, '8 (leve, aos saltos)'], [12, '12'], [16, '16 (cinema mudo)'], [24, '24 (cinema sonoro)']]))
      + L('Começar em (s)', '<input type="number" data-k="ini" min="0" max="' + Math.max(0, T - 0.5).toFixed(1) + '" step="0.5" value="0" style="width:80px;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:4px 6px">') + L('Duração (s)', '<input type="number" data-k="seg" min="1" max="60" step="1" value="' + Math.min(+P.seg || 12, Math.ceil(T)) + '" style="width:80px;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:4px 6px">') + L('Qualidade das imagens', S('q', P.q || 0.62, [[0.45, 'Leve'], [0.62, 'Boa'], [0.8, 'Alta']]))
      + L('Pegar o rolo na mão', '<input type="checkbox" data-k="mao"' + (P.mao === false ? '' : ' checked') + '>') + L('Guardar em "Meus rolos" (campo Carregar rolo)', '<input type="checkbox" data-k="guardar"' + (P.guardar === false ? '' : ' checked') + '>')
      + '<div data-est style="font-size:12px;opacity:.85;margin:8px 0"></div><div style="height:6px;background:#1e293b;border-radius:4px;overflow:hidden" hidden data-bar><i style="display:block;height:100%;width:0;background:#38bdf8"></i></div><div style="display:flex;gap:8px;margin-top:10px"><button data-ir>🎞️ Fazer o rolo</button><button data-ger>🗂️ Meus rolos</button></div><div data-lst style="margin-top:8px;font-size:12px"></div></div>';
    document.body.appendChild(el); try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cab')); } catch (e) { /* ignora */ } let para = false, fazendo = false;
    const k = (n) => el.querySelector('[data-k="' + n + '"]'), le = () => { const [w, h] = k('res').value.split('x').map(Number); return { nome: k('nome').value.trim() || 'Rolo', w, h, fps: +k('fps').value, ini: Math.max(0, Math.min(T - 0.5, +k('ini').value || 0)), seg: Math.max(1, Math.min(60, +k('seg').value || 12)), q: +k('q').value, mao: k('mao').checked, guardar: k('guardar').checked }; };
    const est = () => { const v = le(), s = Math.min(v.seg, T - v.ini), n = Math.round(s * v.fps), kb = n * v.w * v.h * (v.q > 0.7 ? 0.17 : v.q > 0.5 ? 0.115 : 0.085) / 1024 * 1.33; el.querySelector('[data-est]').textContent = 'O filme do Diretor tem ' + T.toFixed(1).replace('.', ',') + ' s. Este rolo: ' + n + ' quadros, ' + (n * PASSO_4P).toFixed(2).replace('.', ',') + ' m, cerca de ' + (kb < 1000 ? Math.round(kb) + ' KB' : (kb / 1024).toFixed(1).replace('.', ',') + ' MB') + ' guardados no mapa.' + (kb > 6000 ? ' ⚠️ Pesado: diminua a resolução, os quadros/s ou a duração.' : ''); }; est(); el.addEventListener('input', est); el.addEventListener('keydown', (e) => e.stopPropagation());
    const fechar = () => { para = true; el.remove(); }; el.querySelector('[data-x]').onclick = fechar;
    el.querySelector('[data-ir]').onclick = async () => { if (fazendo) { para = true; return; } const v = le(); try { localStorage.setItem('rolo375', JSON.stringify({ res: k('res').value, fps: v.fps, seg: v.seg, q: v.q, mao: v.mao, guardar: v.guardar })); } catch (e) { /* ignora */ } fazendo = true; para = false; const b = el.querySelector('[data-ir]'), bar = el.querySelector('[data-bar]'); b.textContent = '⏹ Parar aqui'; bar.hidden = false; const r = await gerarRoloDoDiretor(null, Object.assign(v, { parar: () => para, prog: (i, n) => { bar.firstChild.style.width = (i / n * 100) + '%'; } })); fazendo = false; if (r && el.isConnected) el.remove(); else if (el.isConnected) b.textContent = '🎞️ Fazer o rolo'; };
    const lst = el.querySelector('[data-lst]'), ger = async () => { await lerMeus(); lst.innerHTML = MEUS.length ? MEUS.map((r, i) => '<div style="display:flex;gap:6px;align-items:center;margin:3px 0"><img alt="" src="' + esc(r.quadros[Math.floor(r.quadros.length / 3)]) + '" style="width:48px;border-radius:3px"><span style="flex:1">' + esc(r.nome) + ' (' + resumoRolo(r) + ')</span><button data-pega="' + i + '">Pegar</button><button data-tira="' + i + '" title="Tirar de Meus rolos">🗑️</button></div>').join('') : 'Nenhum rolo guardado ainda.'; }; el.querySelector('[data-ger]').onclick = ger;
    lst.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pega) { const r = MEUS[+b.dataset.pega]; if (window.MaoItens && MaoItens.segurar(window.View3D, 'rolo-filme', { modelo: 'diretor', rolo: r, nome: 'Rolo — ' + r.nome })) { toast('🎞️ "' + r.nome + '" está na mão.'); el.remove(); } } else if (b.dataset.tira) { if (b.dataset.certeza) { MEUS.splice(+b.dataset.tira, 1); await gravarMeus(); ger(); } else { b.dataset.certeza = 1; b.textContent = 'Tirar mesmo?'; } } });
  }
  (function diretor() {
    const CD = window.CinemaDiretor; if (!CD || !CD.abrir) { setTimeout(diretor, 800); return; } if (CD.abrir._rolo314) return;
    const a0 = CD.abrir;
    CD.abrir = function () {
      const r = a0.apply(this, arguments);
      try {
        const jan = document.querySelector('.cinDir'), ref = jan && jan.querySelector('[data-d="render"]');
        if (ref && !jan.querySelector('[data-rolo314]')) { const b = document.createElement('button'); b.type = 'button'; b.dataset.rolo314 = '1'; b.textContent = '🎞️ Rolo'; b.title = 'Fazer um rolo de filme para o cinematógrafo com este filme: escolha a resolução, os quadros por segundo e o trecho'; b.addEventListener('click', (e) => { e.stopPropagation(); dialogoRolo(); }); ref.parentElement.insertBefore(b, ref); }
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
      + '<label>Filme <select data-a="filme">' + Object.keys(ROLOS).filter((k) => !ROLOS[k].virgem).map((k) => '<option value="' + k + '">' + esc(FILMES[ROLOS[k].filme].nome) + '</option>').join('') + '</select></label>'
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
    const aba = (k) => { el.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); Estudo320.guardarAba(txt, k, () => { txt.innerHTML = TXT[k]; if (k === 'metros') { txt.querySelectorAll('input').forEach((i) => i.addEventListener('input', calc)); calc(); } }); };   /* [375ª H] a aba volta como ficou */
    el.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => aba(b.dataset.aba); }); aba(o.aba || 'como');
    el.querySelector('[data-a="fps"]').oninput = (e) => { st.fps = +e.target.value; el.querySelector('[data-v="fps"]').textContent = st.fps; };
    el.querySelector('[data-a="lento"]').onchange = (e) => { st.lento = +e.target.value; };
    el.querySelector('[data-a="filme"]').onchange = (e) => { st.rolo = e.target.value; st.t = 0; };
    el.querySelector('[data-a="pausa"]').onclick = (e) => { st.pausa = !st.pausa; e.target.textContent = st.pausa ? '▶' : '⏸'; };
    el.querySelector('[data-a="zerar"]').onclick = () => { st.t = 0; };
    el.querySelector('[data-a="voz"]').onchange = (e) => { st.voz = e.target.checked; if (!st.voz) try { speechSynthesis.cancel(); } catch (er) { /* ignora */ } };
    const rotEl = el.querySelector('[data-rot]');
    const passoRot = (i) => { /* [375ª I] roteiro que pausa e continua (js/roteiro-pausavel-375.js) */ if (i < 0 || i >= ROTEIRO.length) { Roteiro375.cancelar(st); st.iRot = -1; st.destaque = null; rotEl.hidden = true; return; } st.iRot = i; const R = ROTEIRO[i]; st.destaque = R.parte; rotEl.hidden = false; rotEl.innerHTML = '<b>' + (i + 1) + '/' + ROTEIRO.length + '</b> ' + R.t + ' <button data-a="prox">Próximo ▶</button>'; rotEl.querySelector('[data-a="prox"]').onclick = () => passoRot(i + 1); if (R.parte === 'metros') aba('metros'); if (R.parte === 'lumiere') aba('lumiere'); falar(R.t, st.voz); Roteiro375.agendar(st, () => passoRot(i + 1), Math.max(7000, R.t.length * 75)); };
    Roteiro375.ligar(st, { topo: el.querySelector('[data-a="rot"]'), barra: rotEl, comecar: () => passoRot(0), encerrar: () => passoRot(-1) });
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
      g.fillText('câmera lenta ×1/' + st.lento + ' — ' + (puxa ? 'a garra PUXA o filme (obturador fechado)' : 'filme PARADO na janela: a imagem aparece'), 560, H - 32, W - 572);
      if (dest('metros')) { g.strokeStyle = '#facc15'; g.setLineDash([6, 4]); g.strokeRect(552, H - 88, 360, 64); g.setLineDash([]); }
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
    document.addEventListener('keydown', tecla, true);
    const fechar = () => { el._parar(); el.remove(); if (J === el) J = null; };
    el._parar = () => { cancelAnimationFrame(raf); Roteiro375.cancelar(st); document.removeEventListener('keydown', tecla, true); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } };
    el.querySelector('[data-a="x"]').onclick = fechar;
    return el;
  }


  /* ═════════ [318ª] MODELO 3D EXPLICATIVO ═════════
     "Sobre o cinematógrafo, assim como na documentação do carro tem um modelo 3D explicativo, deve ter um modelo 3D explicativo para o
     cinematógrafo (os vários tipos que tem). O 3D deles deve ser o mesmo que é usado no cenário, deste modo, deve ser bastante detalhado."
     Um Engine3D próprio monta o MESMO objeto do catálogo (mesma construção do cenário: Cinématographe projetando, como câmera no tripé e o
     projetor de 35 mm) com uma parede à frente; o filme corre de verdade (as mesmas funções do 3D: projeção, fita, carretéis, manivela) em
     câmera lenta à escolha; órbita, zoom, raio-X (caixa translúcida), nomes das peças e "ver de perto" de cada uma. */
  const PECAS3D = { lampada: 'Lâmpada e condensador', filme: 'Filme de 35 mm', garra: 'Garra (puxa um quadro)', cruz316: 'Cruz de malta', obturador375: 'Obturador', garra375: 'Garra (puxa um quadro)', excentrico375: 'Excêntrico (move a garra)', lente: 'Objetiva', manivela: 'Manivela', rolo: 'Carretel / bobina de cima', recolhe: 'Bobina de baixo', saco: 'Caixa que recebe o filme', engA376: 'Roda da manivela (64 dentes)', engB376: 'Roda do meio (16 e 32 dentes)', eixoObt376: 'Eixo do obturador', eixoV376: 'Eixo vertical (1 volta por quadro)', dentadoA376: 'Rolete de entrada', dentadoB376: 'Rolete de saída', pinoMalta376: 'Pino da cruz de malta', friccao376: 'Embreagem do carretel', ligar: 'Interruptor', lumiere: 'Caixa do Cinématographe', metros: 'Contador de metros' };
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
    const fechar = () => { st.vivo = false; cancelAnimationFrame(st.raf); try { if (st.E && window.Cinema375) Cinema375.encerrar(st.E); } catch (e) { /* ignora */ } try { if (st.E) st.E.dispose(); } catch (e) { /* ignora */ } el.remove(); if (J3 === el) J3 = null; document.removeEventListener('keydown', tecla, true); };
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
      try { if (window.Cinema375) Cinema375.encerrar(E); } catch (e) { /* ignora */ }
      E.setScene(mapa); st.obj = obj; st.raiz = null;
      (E._group ? E._group.children : []).forEach((g) => { if (!st.raiz && g.userData && g.userData.objRef && g.userData.objRef.id === obj.id) st.raiz = g; });
      if (st.raiz) { const bx = new T.Box3().setFromObject(st.raiz); st.orb.alvo = bx.getCenter(new T.Vector3()); st.orb.d = Math.max(0.8, bx.getSize(new T.Vector3()).length() * 1.4); }
      raioX(); botoes();
    };
    const raioX = () => { if (!st.raiz) return; st.raiz.traverse((x) => { if (!x.isMesh || !x.material || Array.isArray(x.material)) return; const m = x.material; const mad = m.map && /madeira|ma/.test(String(m.name || '')) || (m.color && m.map && x.userData.parte == null); if (st.rx && !x.userData.mat318 && (mad || (m.map && !m.transparent))) { x.userData.mat318 = m; const c2 = m.clone(); c2.transparent = true; c2.opacity = 0.22; c2.depthWrite = false; x.material = c2; } else if (!st.rx && x.userData.mat318) { x.material.dispose(); x.material = x.userData.mat318; delete x.userData.mat318; } }); };
    const partes = () => { const L = []; if (st.raiz) st.raiz.traverse((x) => { const k = x.userData && x.userData.parte; if (k && PECAS3D[k] && !L.some((y) => y.k === k)) L.push({ k, obj: x }); }); return L; };
    const botoes = () => { const box = el.querySelector('[data-pecas]'); box.innerHTML = ''; rot3.innerHTML = ''; st.rotulos = []; partes().forEach(({ k, obj }) => { const b = document.createElement('button'); b.textContent = '🔍 ' + PECAS3D[k]; b.onclick = () => focar(k, obj); box.appendChild(b); const r = document.createElement('div'); r.textContent = PECAS3D[k]; r.style.cssText = 'position:absolute;transform:translate(-50%,-130%);background:rgba(250,204,21,.92);color:#0f172a;font:11px system-ui;padding:1px 6px;border-radius:9px;white-space:nowrap'; rot3.appendChild(r); st.rotulos.push({ r, obj }); }); };
    const focar = (k, obj) => { const bx = new T.Box3().setFromObject(obj), c = bx.getCenter(new T.Vector3()), rr = Math.max(0.03, bx.getSize(new T.Vector3()).length() / 2); st.alvoTo = c; st.dTo = Math.max(0.12, rr * 4); const R = ROTEIRO.find((x) => x.parte === k.replace('375', '')); info.style.display = 'block'; info.innerHTML = '<b>' + esc(PECAS3D[k]) + '</b>' + (R ? '<br>' + esc(R.t) : ''); if (!st.rx && /lumiere|projetor/.test(st.mod) && ['garra', 'cruz316', 'obturador', 'filme', 'lampada'].indexOf(k) >= 0) { st.rx = true; el.querySelector('[data-a="rx"]').checked = true; raioX(); } };
    el.querySelector('[data-a="geral"]').onclick = () => { if (st.raiz) { const bx = new T.Box3().setFromObject(st.raiz); st.alvoTo = bx.getCenter(new T.Vector3()); st.dTo = Math.max(0.8, bx.getSize(new T.Vector3()).length() * 1.4); } info.style.display = 'none'; };
    el.querySelector('[data-a="mod"]').onchange = (e) => { st.mod = e.target.value; st.alvoTo = null; st.dTo = null; info.style.display = 'none'; montar(); };   /* [375ª E] o zoom pedido para uma peça do modelo anterior punha a câmera dentro do novo */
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
      try { Cinema375.passo(dt, null, E); Cinema375.fitas(dt, E); } catch (e) { /* ignora */ }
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
    cinematografo: { r: 'Cinematógrafo: o Cinématographe dos irmãos Lumière (1895) — câmera, copiadora e projetor numa caixa de madeira de ~5 kg movida a manivela — projetando com a lanterna, como câmera no tripé, e um projetor de cinema de 35 mm de duas bobinas.', u: 'E liga/desliga: a lâmpada acende, a manivela gira e o filme é projetado DE VERDADE na parede, tela ou objeto à frente da lente (a imagem fica maior quanto mais longe; largura = distância ÷ razão de projeção, no painel). Numa parede inclinada a imagem entorta; num canto, dobra; sem nada à frente, aparece no ar, à distância escolhida. Sem rolo, só a luz branca. E no carretel tira o rolo (vem para a mão); com um rolo na mão, mire o aparelho e E para carregar (o anterior vem para a mão). Quando o filme acaba, fica na caixa (ou na bobina de baixo): E no aparelho rebobina, e só então dá para ver de novo; no meio do filme, E na manivela rebobina. FILMAR: com um filme virgem no carretel, E começa e para a filmagem; cada quadro é uma foto da cena vista pela objetiva e fica gravado no rolo, que pode ser tirado, guardado no cenário e projetado. Nos dois projetores, E na objetiva troca entre projetar e filmar. Painel: carregar um dos 14 filmes prontos, um rolo colocado no cenário ou um dos "Meus rolos", quadros por segundo da manivela (12–24), onde projetar, brilho, facho, repetir, qualidade e o 🔬 modo estudo. Na troca o rolo antigo sai do eixo, o novo entra e a ponta do filme passa pela janela antes da primeira cena.', m: 'Filme de 35 mm de celuloide; quadro de ~18 × 24 mm com passo de 19 mm. Lumière: 1 perfuração redonda de cada lado por quadro, rolos de ~17 m (≈ 900 quadros ≈ 50 s a 16 q/s), manivela a 2 voltas/s. Projetores posteriores: 4 perfurações retangulares por quadro (padrão Edison), cruz de malta, obturador de 2–3 pás, bobinas de 300 m (≈ 11 min a 24 q/s).', faz: ['Projeta o filme do rolo na superfície à frente', 'Filma a cena de verdade num filme virgem', 'Manivela ligada por engrenagens à garra ou à cruz de malta, ao obturador e aos carretéis', 'Filme que passa de um carretel para o outro e precisa ser rebobinado', 'Cone de luz, cintilação do obturador, poeira, riscos e o tremor da janela', 'Fita, carretéis, garra, obturador, cruz de malta e manivela no ritmo do filme', 'Troca de rolos pela mão ou pelo painel', 'Rolos feitos pelo 🎬 Diretor do 3D'], fontes: FONTES },
    'rolo-filme': { r: 'Rolos de filme de 35 mm: os de 17 m da Lumière ("A saída da fábrica", "A chegada do trem", "O regador regado" — cenas genéricas desenhadas pelo app), dez filmes novos (o almoço do bebê, o barco, o muro que cai e se levanta, a dança serpentina colorida, a viagem à Lua, a fantasia de um traço só, o cavalo a galope, a cidade, o gato e a bola e o filme de teste), bobina de 300 m e os rolos feitos pelo 🎬 Diretor.', u: 'Objeto de mão: mire um cinematógrafo e E para carregar. Os três rolos virgens (5 m, 17 m e 30 m em cores) servem para filmar: a etiqueta do carretel mostra o quanto já foi usado. No 🎬 Diretor do 3D (+ › Ferramentas › Diretor), o botão "🎞️ Rolo" abre as opções (resolução, quadros por segundo, começo, duração e qualidade, com a estimativa de quadros, metros e tamanho no mapa), renderiza o filme, põe o rolo na mão e o guarda em "Meus rolos".', m: 'Rolo Lumière: carretel de madeira, filme enrolado com Ø ~6,4 cm (17 m × 0,15 mm de espessura). Bobina de 300 m: Ø ~25 cm de filme num carretel de 3 raios de ~30 cm. Um rolo do Diretor ocupa quadros × 19 mm de filme.', fontes: FONTES },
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
  window.Cinematografo = { modoDe, capacidade, gravarObj, novoNoAparelho, NOME_VIRGEM, FILMES, ROLOS, estudo, estudo3D, gerarRoloDoDiretor, dialogoRolo, roloDe, duracaoDo, quadrosDo, nomeRolo, quadroNaFita, desenharQuadro, lerMeus, gravarMeus, meus: () => MEUS, setMeus: (L) => { MEUS = L; } };
})();
