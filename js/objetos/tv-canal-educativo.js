/* =====================================================================================================================
 * js/objetos/tv-canal-educativo.js — [322ª rodada, 02/11/2026] 📺 CANAL SABER: O CANAL DE EDUCAÇÃO DA TV (window.CanalEducativo)
 *
 * Pedido verbatim: "Deve ter um canal de educação na tv. Neste canal, deve ser usado o 'modo estudo' dos objetos. O narrador (como o
 * narrador do History Channel) deve ir narrando sobre a história e o funcionamento daquele objeto. Tudo isso, além dos comerciais."
 *
 *  • Canal 9 da TV de tubo (tv-crt), "Canal Saber" (emissora fictícia), ao lado dos canais 2, 4, 7 e 11. CH▲/CH▼ chegam nele.
 *  • Programa "Como Funciona": um objeto por vez, entre os que têm MODO ESTUDO (window.ObjDocsEstudos — TV e monitor de tubo, rádio,
 *    cinematógrafo, plotter Calcomp, IBM PC, papel e livro, veículos, farol…). O canal ABRE o modo estudo de verdade fora da tela e a TV
 *    mostra o quadro dele (o desenho animado do estudo, aba por aba); o narrador lê o resumo do objeto (documentação) e, em cada aba
 *    ("capítulo"), o texto explicativo do próprio estudo — voz grave e pausada, no estilo dos documentários (síntese de fala do navegador,
 *    voz em português), com legenda na parte de baixo da tela.
 *  • INTERVALO COMERCIAL entre um programa e outro: 2 comerciais de marcas fictícias (café, pilhas, sabão, loja, biscoito, banco), com
 *    animação, preço, jingle (Web Audio) e locutor de propaganda (voz mais aguda e rápida).
 *  • Volume da narração = volume da TV × distância (perto da TV, alto; a 8 m, nada). Ninguém assistindo → o canal pausa (fecha o estudo e
 *    para a voz) e recomeça o programa quando alguém voltar.
 *  • "assistir o Canal Saber em tela grande" (E na TV no canal 9): janela flutuante 640 × 480 com o mesmo programa, legenda legível,
 *    ⏭ próximo programa e 🔇 sem narração.
 * Marcas, emissora e locutores fictícios. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CANAL = { n: 9, nome: 'Canal Saber', mhz: 187.25, prog: 'educativo' };
  const V3 = () => window.View3D;
  const agora = () => performance.now();

  /* ───────────────────────── comerciais (marcas fictícias) ───────────────────────── */
  const COMERCIAIS = [
    { marca: 'Café Serra Azul', slogan: 'O cheiro da manhã', preco: 'R$ 14,90', c1: '#3b1f12', c2: '#7c3f1d', obj: 'pacote', fala: 'Café Serra Azul. Torrado devagar, do jeito que o seu avô gostava. Café Serra Azul: o cheiro da manhã.', notas: [523, 659, 784, 659, 880] },
    { marca: 'Pilhas Vigor', slogan: 'Dura mais que a novela', preco: '4 por R$ 9,90', c1: '#0f172a', c2: '#ca8a04', obj: 'pilha', fala: 'Pilhas Vigor! O controle remoto agradece. Pilhas Vigor: dura mais que a novela!', notas: [392, 392, 523, 659, 784] },
    { marca: 'Sabão Brisa', slogan: 'Branco de verdade', preco: 'R$ 7,49', c1: '#0c4a6e', c2: '#38bdf8', obj: 'caixa', fala: 'Sabão em pó Brisa. Tira a mancha, deixa o perfume. Brisa: branco de verdade.', notas: [659, 784, 880, 1047, 880] },
    { marca: 'Lojas Pioneira', slogan: 'Tudo em 10 vezes', preco: '10x sem juros', c1: '#7f1d1d', c2: '#ef4444', obj: 'loja', fala: 'Nesta semana nas Lojas Pioneira: tudo em dez vezes sem juros! Lojas Pioneira, perto de você.', notas: [440, 554, 659, 554, 880] },
    { marca: 'Biscoitos Lua Cheia', slogan: 'Crocante até a última', preco: 'R$ 3,99', c1: '#312e81', c2: '#a78bfa', obj: 'biscoito', fala: 'Biscoitos Lua Cheia, recheio que não acaba. Crocante até a última mordida!', notas: [587, 698, 880, 698, 1175] },
    { marca: 'Banco Horizonte', slogan: 'O seu futuro, em boas mãos', preco: 'conta sem tarifa', c1: '#064e3b', c2: '#10b981', obj: 'cofre', fala: 'Banco Horizonte. Abra a sua conta sem tarifa e comece hoje a cuidar do amanhã. Banco Horizonte: o seu futuro, em boas mãos.', notas: [349, 440, 523, 698, 659] },
  ];
  const ABERTURAS = ['Por trás de cada objeto existe uma história de engenho, erro e persistência.', 'Nesta edição de Como Funciona, vamos abrir, por dentro, uma invenção que mudou o cotidiano.', 'Toda máquina guarda um segredo. Hoje, vamos descobri-lo.'];
  const FECHOS = ['Você assistiu a Como Funciona, no Canal Saber. Até a próxima descoberta.', 'E assim termina mais uma história. Continue com a gente: depois do intervalo, outra invenção.'];

  /* ───────────────────────── estado do canal ───────────────────────── */
  const E = {
    fase: 'parado', faseDesde: 0, tipo: null, rotulo: '', fila: [], falas: [], falaAtual: null, legenda: '', capitulo: '', abas: [], abaI: -1,
    janela: null, fonte: null, comerciais: [], comI: 0, visto: 0, vol: 0, ultimoPrograma: null, semVoz: false, tela: null, pulos: 0,
  };
  function programas() {
    const R = window.ObjDocsEstudos || {}, REG = (window.ObjDet && ObjDet.REG) || {};
    return Object.keys(R).filter((t) => Array.isArray(R[t]) && R[t].some((x) => x && typeof x.abrir === 'function' && !x.roteiro) && (REG[t] || window.ObjDocs));
  }
  function rotuloDe(tipo) {
    try { const d = window.ObjDet?.REG?.[tipo]; const r = (d && d.rotulo) || window.ObjDocs?.dados?.(tipo)?.nome || tipo; return String(r).replace(/\s*\(.*$/, '').replace(/\s+—.*$/, '').trim(); } catch (e) { return tipo; }
  }
  const frases = (txt, max) => String(txt || '').replace(/\s+/g, ' ').replace(/[<>]/g, '').split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9"“(])/).map((s) => s.trim()).filter((s) => s.length >= 18 && s.length <= 300).slice(0, max || 4);

  /* ───────────────────────── voz ───────────────────────── */
  let _vozNarr = null, _vozAnun = null;
  function vozes() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    const pt = vs.filter((v) => /^pt(-|_|$)/i.test(v.lang)); const br = pt.filter((v) => /BR/i.test(v.lang)); const lista = br.length ? br : pt;
    const grave = lista.find((v) => /daniel|antonio|ant[oô]nio|ricardo|felipe|male|masculin|homem|thiago|fabio|f[aá]bio/i.test(v.name));
    _vozNarr = grave || lista[0] || null;
    _vozAnun = lista.find((v) => v !== _vozNarr) || _vozNarr;
  }
  if (window.speechSynthesis) { try { vozes(); speechSynthesis.addEventListener('voiceschanged', vozes); } catch (e) { /* ignora */ } }
  /** fala uma linha; chama fim() quando acabar (ou pelo tempo estimado, se não houver voz/volume) */
  function falar(texto, tipo, fim) {
    const dur = Math.max(2200, texto.length * 62);   /* ~16 caracteres/s: ritmo de documentário */
    let feito = false; const acabar = () => { if (feito) return; feito = true; clearTimeout(to); fim && fim(); };
    const to = setTimeout(acabar, dur + 2500);
    E.legenda = texto;
    const vol = Math.max(0, Math.min(1, E.vol));
    if (!window.speechSynthesis || E.semVoz || vol < 0.04) { clearTimeout(to); setTimeout(acabar, dur); return; }
    try {
      const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR';
      if (tipo === 'anuncio') { u.voice = _vozAnun; u.pitch = 1.25; u.rate = 1.15; } else { u.voice = _vozNarr; u.pitch = 0.72; u.rate = 0.9; }
      u.volume = vol; u.onend = acabar; u.onerror = () => { clearTimeout(to); setTimeout(acabar, Math.min(dur, 2500)); };
      speechSynthesis.speak(u);
    } catch (e) { clearTimeout(to); setTimeout(acabar, dur); }
  }
  function calar() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignora */ } }
  let AC = null;
  function jingle(notas, vol) {
    if (!(vol > 0.04)) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      const t0 = AC.currentTime + 0.05;
      notas.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + i * 0.18); g.gain.exponentialRampToValueAtTime(0.12 * vol, t0 + i * 0.18 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.18 + 0.32); o.connect(g).connect(AC.destination); o.start(t0 + i * 0.18); o.stop(t0 + i * 0.18 + 0.36); });
    } catch (e) { /* sem áudio */ }
  }

  /* ───────────────────────── o modo estudo, aberto fora da tela ───────────────────────── */
  async function abrirEstudo(tipo) {
    fecharEstudo();
    const lista = (window.ObjDocsEstudos && ObjDocsEstudos[tipo]) || [];
    /* [378ª] o estudo pode dizer por qual aba a TV começa (tv378) e quais viram capítulos (data-tv378 na janela): os sete programas de cinema
       partiam das quatro primeiras abas da mesma janela e saíam iguais, e o de sala começava pela aba em 3D, a mais pesada de copiar para a tela */
    const ent = lista.find((x) => x && x.tv378 && typeof x.abrir === 'function') || lista.find((x) => x && !x.roteiro && typeof x.abrir === 'function' && !/tela do pc|teclado/i.test(x.rotulo || '')) || lista.find((x) => x && !x.roteiro && typeof x.abrir === 'function');
    if (!ent) return null;
    const antes = new Set(document.body.children);
    window.__canalSaberAbrindo = true;
    /* [323ª] "Ao iniciar fica aparecendo o painel do modo estudo (na aba varredura)": a janela do estudo aparecia na tela por ~0,5 s (até ser
       levada para fora da tela) a cada programa novo. Agora um MutationObserver esconde qualquer janela nova no mesmo instante em que ela entra
       na página — antes do navegador pintar (o observador roda antes da pintura) —, e ela nunca aparece. */
    const esconder = (el) => { if (!el || el.nodeType !== 1 || antes.has(el) || !(el.querySelector('canvas, [data-aba]') || /crtE|radE|e320|estudo|study/i.test(String(el.className || '')))) return; el.style.setProperty('transform', 'translateX(-40000px)', 'important'); el.style.setProperty('pointer-events', 'none', 'important'); el.style.setProperty('opacity', '0', 'important'); el.setAttribute('aria-hidden', 'true'); el.dataset.canalSaber322 = '1'; };
    const mo = new MutationObserver((lst) => lst.forEach((m) => m.addedNodes.forEach(esconder)));
    mo.observe(document.body, { childList: true });
    try { await ent.abrir({ tipo, id: 'canal-saber-' + tipo }); } catch (e) { /* estudo com erro: o programa segue com os textos */ }
    [...document.body.children].forEach(esconder);
    await new Promise((r) => setTimeout(r, 450));
    mo.disconnect();
    window.__canalSaberAbrindo = false;
    const novos = [...document.body.children].filter((el) => !antes.has(el) && el.querySelector && (el.querySelector('canvas') || el.querySelector('[data-aba]')));
    const el = novos[novos.length - 1]; if (!el) return null;
    el.dataset.canalSaber322 = '1';
    esconder(el); el.style.setProperty('opacity', '1', 'important');   /* fora da tela, mas desenhando (o canvas continua sendo lido para a TV) */
    E.janela = el; E.fonte = null;
    const todas = [...el.querySelectorAll('[data-aba]')].filter((b) => !/pc3d/.test(b.dataset.aba || '')), quer = (el.dataset.tv378 || '').split(',').filter(Boolean);
    E.abas = (quer.length ? quer.map((id) => todas.find((b) => b.dataset.aba === id)).filter(Boolean) : todas).slice(0, 4);
    return el;
  }
  function fecharEstudo() {
    const el = E.janela; E.janela = null; E.fonte = null; E.abas = []; E.abaI = -1;
    if (!el || !el.isConnected) return;
    const b = [...el.querySelectorAll('button')].find((x) => /✕|fechar/i.test((x.textContent || '') + ' ' + (x.title || '')) || x.hasAttribute('data-x') || x.hasAttribute('data-fechar'));
    try { if (b) b.click(); } catch (e) { /* ignora */ }
    setTimeout(() => { if (el.isConnected) el.remove(); }, 200);
  }
  /** o maior canvas visível do estudo que tenha imagem (os 3D sem preserveDrawingBuffer podem vir vazios: troca de canvas) */
  const _sonda = document.createElement('canvas'); _sonda.width = _sonda.height = 8;
  function fonte() {
    const el = E.janela; if (!el || !el.isConnected) return null;
    if (E.fonte && E.fonte.isConnected && E.fonte.offsetParent !== null && E.fonte.width > 40 && agora() - (E.fonteChecada || 0) < 4000) return E.fonte;
    E.fonteChecada = agora();
    const cvs = [...el.querySelectorAll('canvas')].filter((c) => c.width > 60 && c.height > 40 && c.offsetParent !== null).sort((a, b) => b.width * b.height - a.width * a.height);
    const sx = _sonda.getContext('2d', { willReadFrequently: true });
    for (const c of cvs) {
      try { sx.clearRect(0, 0, 8, 8); sx.drawImage(c, 0, 0, 8, 8); const d = sx.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i]; if (s > 0) { E.fonte = c; return c; } } catch (e) { /* outro */ }
    }
    E.fonte = null; return null;
  }
  function textoDaAba() {
    const el = E.janela; if (!el) return '';
    /* [378ª] cada aba do estudo guarda o seu painel, só escondido (375ª H): pegava-se o texto do primeiro painel, e todos os capítulos do programa
       repetiam a narração da 1ª aba. Vale só o que está à vista. */
    const vis = (d) => d.getClientRects().length > 0, alvo = [...el.querySelectorAll('[data-txt]')].find(vis) || [...el.querySelectorAll('.txt, .texto, .explica, .explicacao, [data-texto]')].find(vis);
    if (alvo) { const c = alvo.cloneNode(true); c.querySelectorAll('button, input, select, script, style').forEach((x) => x.remove()); c.querySelectorAll('br').forEach((x) => x.replaceWith(' ')); c.querySelectorAll('p, div, li, td, h3, h4').forEach((x) => x.append(' ')); return c.textContent || ''; }   /* [378ª] o narrador lia o rótulo dos botões ("Abrir no 3D") */
    let melhor = null, n = 0;
    el.querySelectorAll('p, div').forEach((d) => { if (!vis(d) || d.closest('header, button, .abas, .ctl, .cab')) return; const t = (d.innerText || '').trim(); if (t.length > n && t.length < 4000 && d.children.length < 12) { n = t.length; melhor = t; } });
    return melhor || '';
  }

  /* ───────────────────────── a programação (máquina de estados) ───────────────────────── */
  function fase(f) { E.fase = f; E.faseDesde = agora(); }
  function proximoTipo() {
    const P = programas(); if (!P.length) return null;
    if (!E.fila.length) { E.fila = P.slice().sort(() => Math.random() - 0.5); if (E.fila[0] === E.ultimoPrograma && E.fila.length > 1) E.fila.push(E.fila.shift()); }
    return E.fila.shift();
  }
  async function comecarPrograma() {
    const tipo = proximoTipo();
    if (!tipo) { fase('semPrograma'); return; }
    E.tipo = tipo; E.ultimoPrograma = tipo; E.rotulo = rotuloDe(tipo); E.capitulo = 'Abertura'; E.legenda = '';
    fase('abertura'); jingle([392, 523, 659, 784, 1047], E.vol);
    const tx = (window.ObjDocs && ObjDocs.dados && (ObjDocs.dados(tipo) || {}).textos) || {};
    E.falas = [ABERTURAS[Math.floor(Math.random() * ABERTURAS.length)], `Hoje: ${E.rotulo}.`].concat(frases(tx.r, 3), frases(tx.m, 2));
    abrirEstudo(tipo).then(() => { if (E.tipo === tipo) { E.abaI = -1; } });
    setTimeout(() => { if (E.fase === 'abertura' && E.tipo === tipo) { fase('programa'); falarProxima(); } }, 4200);
  }
  function falarProxima() {
    if (E.fase !== 'programa') return;
    const f = E.falas.shift();
    if (f) { E.falaAtual = f; falar(f, 'narrador', () => { E.falaAtual = null; setTimeout(falarProxima, 450); }); return; }
    /* acabaram as falas deste capítulo: próxima aba do estudo */
    E.abaI++;
    if (E.janela && E.janela.isConnected && E.abaI < E.abas.length) {
      const b = E.abas[E.abaI]; try { b.click(); } catch (e) { /* ignora */ }
      E.capitulo = `Capítulo ${E.abaI + 1}: ${(b.textContent || '').replace(/^[^\wÀ-ÿ]+/, '').trim()}`; E.fonte = null;
      setTimeout(() => { E.falas = [E.capitulo + '.'].concat(frases(textoDaAba(), 4)); falarProxima(); }, 700);
      return;
    }
    E.capitulo = 'Encerramento'; E.falas = [];
    falar(FECHOS[Math.floor(Math.random() * FECHOS.length)], 'narrador', () => { fecharEstudo(); comecarIntervalo(); });
  }
  function comecarIntervalo() {
    fase('intervalo'); E.legenda = ''; E.capitulo = 'Intervalo';
    const pool = COMERCIAIS.slice().sort(() => Math.random() - 0.5); E.comerciais = pool.slice(0, 2); E.comI = -1; proximoComercial();
  }
  function proximoComercial() {
    if (E.fase !== 'intervalo') return;
    E.comI++; const c = E.comerciais[E.comI];
    if (!c) { E.legenda = ''; fase('vinheta'); setTimeout(() => { if (E.fase === 'vinheta') comecarPrograma(); }, 2500); return; }
    E.comDesde = agora(); jingle(c.notas, E.vol);
    setTimeout(() => { if (E.fase === 'intervalo') falar(c.fala, 'anuncio', () => setTimeout(proximoComercial, 900)); }, 900);   /* [378ª] desligando a TV nesse 0,9 s, o anúncio falava mesmo assim */
  }
  function pausar() {
    if (E.fase === 'parado') return;
    calar(); fecharEstudo(); fase('parado'); E.legenda = ''; E.falas = [];
    if (E.tipo) E.fila.unshift(E.tipo);   /* o mesmo programa recomeça quando alguém voltar a assistir */
  }
  function pular() { calar(); fecharEstudo(); E.falas = []; fase('parado'); comecarPrograma(); }
  /* ninguém assistindo há 2,5 s → pausa */
  setInterval(() => { if (E.fase !== 'parado' && agora() - E.visto > 2500 && !(E.tela && E.tela.isConnected)) pausar(); }, 700);

  /* ───────────────────────── desenho da tela ───────────────────────── */
  function quebrar(g, txt, larg) { const ps = String(txt || '').split(' '), ls = []; let l = ''; ps.forEach((p) => { const t = l ? l + ' ' + p : p; if (g.measureText(t).width > larg && l) { ls.push(l); l = p; } else l = t; }); if (l) ls.push(l); return ls; }
  function selo(g, w, h, k) {
    g.save(); g.globalAlpha = 0.85; g.fillStyle = '#fbbf24'; g.font = `bold ${Math.round(11 * k)}px Georgia, serif`; g.textAlign = 'right'; g.fillText('SABER', w - 8 * k, 16 * k);
    g.fillStyle = '#fff'; g.font = `${Math.round(7 * k)}px sans-serif`; g.fillText('canal 9', w - 8 * k, 25 * k); g.restore();
  }
  function legenda(g, w, h, k) {
    if (!E.legenda) return;
    g.save(); g.font = `${Math.round(10 * k)}px sans-serif`; const ls = quebrar(g, E.legenda, w - 20 * k).slice(-3);
    const lh = 12 * k, hh = ls.length * lh + 8 * k;
    g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(6 * k, h - hh - 6 * k, w - 12 * k, hh);
    g.fillStyle = '#fef9c3'; g.textAlign = 'center'; ls.forEach((l, i) => g.fillText(l, w / 2, h - hh - 6 * k + 4 * k + lh * (i + 0.85)));
    g.restore();
  }
  function desenharComercial(g, w, h, t, k) {
    const c = E.comerciais[E.comI]; if (!c) return;
    const p = Math.min(1, (agora() - (E.comDesde || 0)) / 900);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c.c1); gr.addColorStop(1, c.c2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.05 + 0.03 * Math.sin(t / 500 + i)) + ')'; g.beginPath(); g.arc((i * 61 + t / 30) % (w + 40) - 20, h * (0.2 + (i % 3) * 0.25), 18 * k + i * 3, 0, 7); g.fill(); }
    const cx = w * 0.3, cy = h * 0.5, s = (0.7 + 0.3 * p) * k, bob = Math.sin(t / 300) * 3 * k;
    g.save(); g.translate(cx, cy + bob); g.scale(s, s);
    if (c.obj === 'pilha') { g.fillStyle = '#111'; g.fillRect(-14, -40, 28, 80); g.fillStyle = '#eab308'; g.fillRect(-14, -40, 28, 30); g.fillStyle = '#ddd'; g.fillRect(-5, -46, 10, 6); }
    else if (c.obj === 'pacote') { g.fillStyle = '#5b2a10'; g.fillRect(-26, -38, 52, 76); g.fillStyle = '#fde68a'; g.fillRect(-20, -14, 40, 22); g.fillStyle = '#5b2a10'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('CAFÉ', 0, 1); }
    else if (c.obj === 'caixa') { g.fillStyle = '#e0f2fe'; g.fillRect(-28, -36, 56, 72); g.fillStyle = '#0284c7'; g.beginPath(); g.arc(0, -4, 16, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('BRISA', 0, 0); }
    else if (c.obj === 'biscoito') { g.fillStyle = '#d97706'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.fillStyle = '#78350f'; [[-10, -8], [8, -12], [12, 8], [-6, 12], [0, 0]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }); }
    else if (c.obj === 'cofre') { g.fillStyle = '#d1d5db'; g.fillRect(-30, -30, 60, 60); g.strokeStyle = '#374151'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(10 * Math.cos(t / 400), 10 * Math.sin(t / 400)); g.stroke(); }
    else { g.fillStyle = '#fee2e2'; g.fillRect(-34, -20, 68, 46); g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(-40, -20); g.lineTo(0, -44); g.lineTo(40, -20); g.fill(); g.fillStyle = '#7f1d1d'; g.fillRect(-8, 6, 16, 20); }
    g.restore();
    g.save(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `bold ${Math.round(17 * k)}px Arial, sans-serif`;
    quebrar(g, c.marca, w * 0.46).forEach((l, i) => g.fillText(l, w * 0.52, h * 0.3 + i * 18 * k));
    g.font = `italic ${Math.round(10 * k)}px Georgia, serif`; g.fillStyle = '#fef3c7'; quebrar(g, c.slogan, w * 0.44).forEach((l, i) => g.fillText(l, w * 0.52, h * 0.55 + i * 12 * k));
    g.fillStyle = '#facc15'; g.fillRect(w * 0.52, h * 0.68, Math.min(w * 0.44, g.measureText(c.preco).width * 1.6 + 12 * k), 18 * k);
    g.fillStyle = '#111'; g.font = `bold ${Math.round(11 * k)}px Arial`; g.fillText(c.preco, w * 0.52 + 6 * k, h * 0.68 + 13 * k);
    g.font = `${Math.round(7 * k)}px sans-serif`; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText('INTERVALO COMERCIAL', 8 * k, 14 * k); g.restore();
  }
  /** desenha o canal num contexto qualquer (a tela da TV 256×192 ou a janela grande) */
  function desenhar(g, w, h, t) {
    const k = w / 256;
    if (E.fase === 'intervalo') { desenharComercial(g, w, h, t, k); legenda(g, w, h, k); return; }
    if (E.fase === 'abertura' || E.fase === 'vinheta' || E.fase === 'parado' || E.fase === 'semPrograma') {
      const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#1e3a8a'); gr.addColorStop(1, '#020617'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const a = Math.min(1, (agora() - E.faseDesde) / 1200);
      g.save(); g.globalAlpha = a; g.translate(w / 2, h * 0.36); g.rotate(Math.sin(t / 900) * 0.05);
      g.strokeStyle = '#fbbf24'; g.lineWidth = 2 * k; g.beginPath(); g.arc(0, 0, 22 * k, 0, 7); g.stroke();
      for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(0, 0, 30 * k, 10 * k, (i * Math.PI) / 3 + t / 1500, 0, 7); g.stroke(); }
      g.restore();
      g.fillStyle = '#fbbf24'; g.textAlign = 'center'; g.font = `bold ${Math.round(18 * k)}px Georgia, serif`; g.fillText('CANAL SABER', w / 2, h * 0.66);
      g.fillStyle = '#e2e8f0'; g.font = `${Math.round(9 * k)}px sans-serif`;
      const sub = E.fase === 'abertura' ? 'Como Funciona: ' + E.rotulo : E.fase === 'semPrograma' ? 'Programação em breve' : E.fase === 'vinheta' ? 'A seguir: Como Funciona' : 'Como Funciona';
      quebrar(g, sub, w - 24 * k).slice(0, 2).forEach((l, i) => g.fillText(l, w / 2, h * 0.78 + i * 11 * k));
      g.textAlign = 'left'; return;
    }
    /* programa: o quadro do modo estudo, com um zoom lento (efeito documentário) */
    g.fillStyle = '#0b1020'; g.fillRect(0, 0, w, h);
    const f = fonte();
    if (f) {
      const z = 1.04 + 0.04 * Math.sin(t / 7000), ar = f.width / f.height, ah = w / h;
      let sw = f.width, sh = f.height; if (ar > ah) sw = f.height * ah; else sh = f.width / ah;
      sw /= z; sh /= z; const sx = (f.width - sw) / 2 + Math.sin(t / 9000) * (f.width - sw) * 0.3, sy = (f.height - sh) / 2;
      try { g.drawImage(f, Math.max(0, sx), Math.max(0, sy), sw, sh, 0, 0, w, h); } catch (e) { /* ignora */ }
    } else {
      g.fillStyle = '#e2e8f0'; g.textAlign = 'center'; g.font = `bold ${Math.round(16 * k)}px Georgia, serif`;
      quebrar(g, E.rotulo, w - 30 * k).slice(0, 3).forEach((l, i) => g.fillText(l, w / 2, h * 0.38 + i * 18 * k)); g.textAlign = 'left';
    }
    if (E.capitulo) { g.save(); g.font = `bold ${Math.round(8 * k)}px sans-serif`; const tw = g.measureText(E.capitulo).width; g.fillStyle = 'rgba(15,23,42,.75)'; g.fillRect(6 * k, 6 * k, Math.min(w * 0.7, tw + 10 * k), 13 * k); g.fillStyle = '#fbbf24'; g.fillText(E.capitulo.slice(0, 60), 11 * k, 15.5 * k); g.restore(); }
    selo(g, w, h, k); legenda(g, w, h, k);
  }

  /** chamado pela TV (tv-monitor-crt-funcionais.js) a cada quadro em que ela está no canal 9 */
  function pintarTv(g, w, h, t, o) {
    E.visto = agora();
    const cam = V3() && V3()._camera; const d = cam && o ? Math.hypot(o.x - cam.x, o.y - cam.z) : 3;
    const vTv = (o && o.volume != null ? +o.volume : 12) / 20;
    E.vol = (E.tela && E.tela.isConnected) ? Math.max(vTv, 0.5) : vTv * Math.max(0, 1 - d / 8);
    if (E.fase === 'parado') comecarPrograma();
    desenhar(g, w, h, t);
  }

  /* ───────────────────────── tela grande ───────────────────────── */
  function telaGrande() {
    if (E.tela && E.tela.isConnected) { E.tela.remove(); E.tela = null; return; }
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    const ov = document.createElement('div'); ov.className = 'canal-saber322';
    ov.style.cssText = 'position:fixed;right:18px;top:70px;z-index:2147483000;background:#0b0f17;border:1px solid #334155;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.6);padding:6px;color:#e2e8f0;font:12px system-ui,sans-serif';
    ov.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><b style="flex:1">📺 Canal Saber (canal 9) — Como Funciona</b>'
      + '<button type="button" class="btn secondary sm" data-p title="Próximo programa">⏭</button><button type="button" class="btn secondary sm" data-m title="Liga/desliga a narração (a legenda continua)">🔇</button><button type="button" class="btn secondary sm" data-x title="Fechar a tela grande">✕</button></div>'
      + '<canvas width="640" height="480" style="display:block;width:min(640px,80vw);height:auto;border-radius:6px;background:#000"></canvas>';
    document.body.appendChild(ov); E.tela = ov;
    const cv = ov.querySelector('canvas'), g = cv.getContext('2d');
    ov.querySelector('[data-x]').onclick = () => { ov.remove(); E.tela = null; };
    ov.querySelector('[data-p]').onclick = () => pular();
    const bm = ov.querySelector('[data-m]'); bm.onclick = () => { E.semVoz = !E.semVoz; bm.textContent = E.semVoz ? '🔊' : '🔇'; if (E.semVoz) calar(); };
    ['pointerdown', 'mousedown', 'keydown'].forEach((ev) => ov.addEventListener(ev, (e) => e.stopPropagation()));
    let ult = 0;
    const loop = (ts) => { if (!ov.isConnected) return; requestAnimationFrame(loop); if (ts - ult < 66) return; ult = ts; E.visto = agora(); if (E.fase === 'parado') { E.vol = Math.max(E.vol, 0.5); comecarPrograma(); } desenhar(g, cv.width, cv.height, ts); g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < cv.height; y += 3) g.fillRect(0, y, cv.width, 1); };
    requestAnimationFrame(loop);
  }

  /* ───────────────────────── ligar no aparelho ───────────────────────── */
  function instalar() {
    const C = window.CRTFuncional; if (!C || !Array.isArray(C.CANAIS)) return false;
    if (!C.CANAIS.some((c) => c.n === CANAL.n)) { C.CANAIS.push(CANAL); C.CANAIS.sort((a, b) => a.n - b.n); }
    const I = window.Interacao;
    if (I && I.registrar && !I._canalSaber322) {
      I._canalSaber322 = true;
      I.registrar({ id: 'canal-saber-322', prioridade: 32, alvo(m) {
        const o = m.obj; if (!o || o.tipo !== 'tv-crt' || !o.ligado || m.dist > 4 || +o.canalNum !== CANAL.n) return null;
        if (m.parte && /^(ch|vol|antena|tampa)/.test(m.parte)) return null;
        return { rotulo: (E.tela && E.tela.isConnected) ? 'fechar a tela grande do Canal Saber' : 'assistir o Canal Saber em tela grande', executar: () => telaGrande() };
      } });
    }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 800); setTimeout(() => clearInterval(t), 30000); }

  window.CanalEducativo = { CANAL, COMERCIAIS, pintarTv, desenhar, telaGrande, pular, pausar, programas, estado: () => ({ fase: E.fase, tipo: E.tipo, rotulo: E.rotulo, capitulo: E.capitulo, legenda: E.legenda, abas: E.abas.length, janela: !!(E.janela && E.janela.isConnected), fonte: !!E.fonte, vol: E.vol }), _E: E };
})();
