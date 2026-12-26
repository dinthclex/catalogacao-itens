/* js/objetos/robo-ajudante-366.js — [366ª, lote 6] ROBÔ AJUDANTE HUMANOIDE (conserta PCs, responde perguntas) + janela dos robôs mais clara
 *
 * Pedidos:
 *  • "Robô ajudante: um humanoide que conserta coisas (PCs)."
 *  • "Na janela 'ver e programar' do robô, os botões 'Rodar programa', 'Fazer' e 'Rodar o grafo' não têm destaque ao passar o mouse nem
 *    ao clicar, e o campo de texto à esquerda do 'Fazer' não tem contraste."
 *  • "O robô pode usar o buscador e responder perguntas."
 *
 * O QUE FAZ (nota de pesquisa 242, assets/pesquisas/vela-piso-tatil-aletas-robo-ajudante-366.md):
 *  • Objeto "robo-ajudante" (Robótica): humanoide de 1,62 m — cabeça com viseira e olhos de LED, pescoço, tronco com painel e LED de
 *    estado, mochila de bateria, braços com ombro/cotovelo/punho e mãos com pinça de 3 dedos, cinto de ferramentas (chave de fenda,
 *    multímetro, alicate), pernas com joelho e pés. Ele anda pelo mesmo sistema dos outros robôs (programas, comandos, base, grafo):
 *    entra em RobosProgramas.TIPOS. As pernas e os braços balançam quando ele anda; quando para num PC, os braços vão para a frente e
 *    as mãos "trabalham"; a cabeça olha em volta parada; o LED do peito muda de cor (verde parado, azul andando, laranja consertando).
 *  • Conserto de PCs (tarefa "💻 Fazer os PCs funcionarem"): além do que todos os robôs fazem (fechar a tampa, ligar a chave I/O da
 *    fonte, apertar o POWER, religar se travou), o ajudante LIGA OS CABOS que faltam (monitor — com adaptador VGA→HDMI se o vídeo da
 *    placa-mãe não casa com o monitor —, teclado, mouse, impressora, rede e tomada; PCVideo366.ligarTudo) e corrige o "sem sinal"
 *    (cabo de vídeo na porta errada: muda o cabo para a porta ativa). Peça faltando (placa de vídeo, memória, disco) ele só relata.
 *  • Perguntas: no campo do "Fazer", uma pergunta ("como ligo o PC?", "quantos objetos tem o app?", "o que é piso tátil?") vai ao
 *    buscador do app (SearchEngineInterpreter.responder — o mesmo do www.buscador.com dos PCs e do 🔎 Buscar), e o robô responde no
 *    registro, num balão acima da cabeça no 3D e, se a voz estiver ligada, falando (speechSynthesis, pt-BR). "🌐 Ver no buscador"
 *    mostra a página de resultados dentro da janela. Vale para todos os robôs; o ajudante tem a voz ligada por padrão.
 *  • Janela dos robôs: botões com destaque ao passar o mouse (mais claro, borda), ao clicar (afunda) e com foco pelo teclado; os campos
 *    de texto e listas com fundo escuro e texto claro (contraste ≥ 7:1) e o marcador de texto legível.
 */
(function () {
  'use strict';
  const TIPO = 'robo-ajudante';
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════════ CSS da janela dos robôs (destaque e contraste) ═════════════ */
  const CSS = '.rbApp button,.rbJanela button{transition:background .12s,border-color .12s,transform .06s,box-shadow .12s}'
    + '.rbApp button:hover,.rbJanela button:hover{background:rgba(148,163,184,.32)!important;border-color:#94a3b8!important;box-shadow:0 0 0 1px rgba(148,163,184,.35)}'
    + '.rbApp button.pri:hover,.rbApp button[data-g="rodar"]:hover{background:#22c55e!important;border-color:#86efac!important;box-shadow:0 0 0 2px rgba(34,197,94,.35)}'
    + '.rbApp button:active,.rbJanela button:active{transform:translateY(1px) scale(.97);background:rgba(148,163,184,.5)!important}'
    + '.rbApp button.pri:active,.rbApp button[data-g="rodar"]:active{background:#15803d!important}'
    + '.rbApp button:focus-visible,.rbJanela button:focus-visible{outline:2px solid #60a5fa;outline-offset:1px}'
    + '.rbApp button[data-g="rodar"]{background:#16a34a;color:#fff;border-color:#16a34a}'
    + '.rbApp input,.rbApp select,.rbApp textarea{background:#0f172a!important;color:#f1f5f9!important;border:1px solid #64748b!important;border-radius:5px}'
    + '.rbApp input::placeholder,.rbApp textarea::placeholder{color:#a8b3c4!important;opacity:1}'
    + '.rbApp input:focus,.rbApp select:focus,.rbApp textarea:focus{outline:2px solid #60a5fa;outline-offset:0;border-color:#60a5fa!important}'
    + '.rbApp .ra366-resp{border-left:3px solid #60a5fa;background:rgba(96,165,250,.12);padding:6px 8px;border-radius:0 6px 6px 0;font-size:12.5px;line-height:1.4}'
    + '.rbApp .ra366-resp .mut{opacity:.8;font-size:11.5px}.rbApp .ra366-pag{max-height:260px;overflow:auto;background:#fff;color:#111;border-radius:6px;padding:6px;margin-top:4px}';
  function css() { if (document.getElementById('ra366Css')) return; const s = document.createElement('style'); s.id = 'ra366Css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  /* ═════════════ modelo 3D (humanoide) ═════════════ */
  const VIVOS = new Set();   /* { o, partes, t } das malhas montadas */
  function build(P, c, k) {
    const { K, T } = c, o = c.obj || {};
    const corpo = K.plastico(k === 'oficina' ? 0xf2b134 : 0xe8ebef, 0.42), escuro = K.plastico(0x2a2f36, 0.5), junta = K.metal(0x6b7280, 0.35), borr = K.borracha(0x1b1d20);
    const visor = K.tela(0x06121c), led = K.emissor(0x38bdf8, 1.6), aco = K.metal(0xb8bec7, 0.25), cabo = K.plastico(0xd62f2f, 0.5), amar = K.plastico(0xf2c230, 0.5);
    const partes = {};
    /* pernas (quadril em y = 0,86) */
    [-1, 1].forEach((s) => {
      partes['perna' + s] = P.sub(s * 0.095, 0.86, 0, { parte: 'perna' + s }, (Q) => {
        Q.esfera(0.05, 0, 0, 0, junta);
        Q.caixa(0.11, 0.36, 0.12, 0, -0.2, 0, corpo, { r: 0.03 });
        partes['joelho' + s] = Q.sub(0, -0.4, 0, { parte: 'joelho' + s }, (R) => {
          R.esfera(0.045, 0, 0, 0, junta);
          R.caixa(0.095, 0.36, 0.1, 0, -0.2, 0, corpo, { r: 0.025 });
          R.caixa(0.11, 0.05, 0.22, 0, -0.42, 0.035, escuro, { r: 0.015 });   /* pé (bico para a frente, +z) */
          R.caixa(0.112, 0.012, 0.222, 0, -0.448, 0.035, borr);
        });
      });
    });
    /* quadril e tronco */
    P.caixa(0.3, 0.1, 0.18, 0, 0.9, 0, escuro, { r: 0.03 });
    P.caixa(0.36, 0.42, 0.22, 0, 1.17, 0, corpo, { r: 0.05 });
    P.caixa(0.2, 0.14, 0.01, 0, 1.24, 0.112, escuro);                        /* painel do peito */
    partes.led = P.add(new T.CircleGeometry(0.022, 20), K.emissor(0x22c55e, 2), 0, 1.24, 0.118, { solta: true, parte: 'led' });
    [-0.06, -0.02].forEach((x, i) => P.caixa(0.03, 0.008, 0.004, x + 0.075, 1.2 - i * 0.025, 0.118, led));
    P.caixa(0.26, 0.3, 0.09, 0, 1.18, -0.15, escuro, { r: 0.02 });            /* mochila (bateria) */
    P.caixa(0.08, 0.02, 0.005, 0, 1.3, -0.197, K.emissor(0x22c55e, 1.2));
    /* cinto de ferramentas */
    P.caixa(0.38, 0.05, 0.235, 0, 0.98, 0, K.plastico(0x5b3a22, 0.7));
    P.caixa(0.06, 0.08, 0.04, 0.13, 0.95, 0.12, K.plastico(0x5b3a22, 0.7));   /* bolso */
    P.cil(0.008, 0.008, 0.1, 0.13, 1.0, 0.125, cabo); P.cil(0.0025, 0.0025, 0.07, 0.13, 1.08, 0.125, aco);   /* chave de fenda */
    P.caixa(0.05, 0.08, 0.025, -0.13, 0.95, 0.125, amar, { r: 0.006 }); P.caixa(0.034, 0.024, 0.002, -0.13, 0.97, 0.139, visor);   /* multímetro */
    /* pescoço e cabeça (gira olhando em volta) */
    P.cil(0.04, 0.045, 0.07, 0, 1.415, 0, junta);
    partes.cabeca = P.sub(0, 1.45, 0, { parte: 'cabeca' }, (Q) => {
      Q.caixa(0.2, 0.2, 0.2, 0, 0.1, 0, corpo, { r: 0.06 });
      Q.caixa(0.17, 0.07, 0.02, 0, 0.11, 0.095, visor, { r: 0.01 });
      [-1, 1].forEach((s) => Q.esfera(0.014, s * 0.04, 0.11, 0.105, led));
      [-1, 1].forEach((s) => Q.cil(0.025, 0.025, 0.02, s * 0.105, 0.1, 0, junta, { rz: Math.PI / 2 }));   /* "orelhas" (microfones) */
      Q.cil(0.004, 0.004, 0.07, 0.05, 0.23, -0.03, aco); Q.esfera(0.011, 0.05, 0.27, -0.03, K.emissor(0xef4444, 1.4));   /* antena */
    });
    /* braços: ombro em y = 1.34 */
    [-1, 1].forEach((s) => {
      partes['braco' + s] = P.sub(s * 0.215, 1.34, 0, { parte: 'braco' + s }, (Q) => {
        Q.esfera(0.055, 0, 0, 0, junta);
        Q.caixa(0.08, 0.27, 0.09, 0, -0.15, 0, corpo, { r: 0.025 });
        partes['cotovelo' + s] = Q.sub(0, -0.3, 0, { parte: 'cotovelo' + s }, (R) => {
          R.esfera(0.042, 0, 0, 0, junta);
          R.caixa(0.07, 0.24, 0.08, 0, -0.13, 0, corpo, { r: 0.02 });
          partes['mao' + s] = R.sub(0, -0.27, 0, { parte: 'mao' + s }, (M) => {
            M.caixa(0.06, 0.05, 0.065, 0, -0.01, 0, escuro, { r: 0.012 });
            [-0.022, 0, 0.022].forEach((z, i) => M.caixa(0.012, 0.055, 0.012, i === 1 ? -s * 0.022 : s * 0.018, -0.06, z, junta, { r: 0.004 }));   /* pinça de 3 dedos */
          });
        });
      });
    });
    /* tudo do robô fica fora do "assar" (as partes se mexem) e guarda as referências para animar */
    const ref = { o, partes, t0: performance.now() * 0.001 + Math.random() * 10, ant: null };
    const ancora = P.add(new T.BoxGeometry(0.001, 0.001, 0.001), K.plastico(0x000000), 0, 0.5, 0, { solta: true });
    ancora.userData.semAssar = true; ancora.frustumCulled = false; ancora.onBeforeRender = () => animar(ref, ancora);
    ref.ancora = ancora; VIVOS.add(ref);
  }
  /* estado do robô (andando / consertando / parado) a partir do laço dos robôs */
  function estado(o) {
    const RP = window.RobosProgramas, r = RP && RP.S && RP.S.rt && RP.S.rt.get(o.id); if (!r || !r.tarefa) return { modo: 'parado', v: 0 };
    const a = r.acoes && r.acoes[0], st = norm(r.status || '');
    if (a && (a.esperar || a.fazer) && /diagnost|consert|conect|liga/.test(st + ' ' + norm(a.rot || ''))) return { modo: 'trabalhando', v: 0 };
    if (a && a.ir) return { modo: 'andando', v: r.v || 0 };
    return { modo: /diagnost|consert/.test(st) ? 'trabalhando' : 'parado', v: r.v || 0 };
  }
  const CORES = { parado: 0x22c55e, andando: 0x3b82f6, trabalhando: 0xf59e0b };
  function animar(ref, ancora) {
    const now = performance.now() * 0.001; if (ref._t === now) return; const dt = Math.min(0.1, ref._t ? now - ref._t : 0.016); ref._t = now;
    ref.ultimo = performance.now();
    const p = ref.partes, o = ref.o; let e = { modo: 'parado', v: 0 };
    try { e = estado(o); } catch (er) { /* ignora */ }
    /* fase da passada proporcional à velocidade (passo de ~0,55 m) */
    ref.fase = (ref.fase || 0) + (e.modo === 'andando' ? Math.max(0.25, e.v) * dt / 0.55 * Math.PI : 0);
    const alvo = e.modo === 'andando' ? 1 : 0; ref.anda = (ref.anda || 0) + (alvo - (ref.anda || 0)) * Math.min(1, dt * 6);
    const tr = e.modo === 'trabalhando' ? 1 : 0; ref.trab = (ref.trab || 0) + (tr - (ref.trab || 0)) * Math.min(1, dt * 4);
    const sw = Math.sin(ref.fase) * 0.45 * ref.anda, t = now - ref.t0;
    const set = (g, ax, v) => { if (g) g.rotation[ax] = v; };
    set(p['perna-1'], 'x', sw); set(p['perna1'], 'x', -sw);
    set(p['joelho-1'], 'x', Math.max(0, -Math.sin(ref.fase - 0.6)) * 0.6 * ref.anda); set(p['joelho1'], 'x', Math.max(0, Math.sin(ref.fase - 0.6)) * 0.6 * ref.anda);
    /* braços: balançam ao andar; para a frente trabalhando (mãos mexendo) */
    const mexe = Math.sin(t * 7) * 0.12 * ref.trab;
    set(p['braco-1'], 'x', -sw * 0.8 * (1 - ref.trab) - 0.95 * ref.trab + mexe); set(p['braco1'], 'x', sw * 0.8 * (1 - ref.trab) - 1.05 * ref.trab - mexe);
    set(p['cotovelo-1'], 'x', -0.25 * ref.anda - 0.6 * ref.trab); set(p['cotovelo1'], 'x', -0.25 * ref.anda - 0.5 * ref.trab);
    set(p['mao-1'], 'y', Math.sin(t * 9) * 0.6 * ref.trab); set(p['mao1'], 'z', Math.sin(t * 5) * 0.3 * ref.trab);
    /* cabeça: olha em volta quando parado, para baixo trabalhando */
    if (p.cabeca) { p.cabeca.rotation.y = Math.sin(t * 0.45) * 0.5 * (1 - ref.anda) * (1 - ref.trab); p.cabeca.rotation.x = 0.35 * ref.trab; }
    /* LED do peito */
    if (p.led && p.led.material) { const c = CORES[e.modo]; if (ref.corLed !== c) { ref.corLed = c; p.led.material = p.led.material.clone(); p.led.material.color.setHex(c); p.led.material.emissive.setHex(c); } }
    /* balão de fala */
    balaoQuadro(ref, ancora);
  }
  setInterval(() => { VIVOS.forEach((r) => { let n = r.ancora, ok = false; while (n) { if (n.isScene) { ok = true; break; } n = n.parent; } if (!ok && performance.now() - (r.ultimo || 0) > 4000) VIVOS.delete(r); }); }, 5000);

  /* ═════════════ balão de fala (sprite acima da cabeça) ═════════════ */
  const FALAS = new Map();   /* id → { texto, ate } */
  function balaoQuadro(ref, ancora) {
    const f = FALAS.get(ref.o.id), T = window.View3D && View3D._engine && View3D._engine.THREE; if (!T) return;
    if (!f || f.ate < performance.now()) { if (ref.balao) { ref.balao.visible = false; } return; }
    if (!ref.balao || ref.balaoTxt !== f.texto) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
      g.fillStyle = 'rgba(255,255,255,0.96)'; g.strokeStyle = '#1e3a8a'; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(6, 6, 500, 200, 26) : g.rect(6, 6, 500, 200); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(230, 204); g.lineTo(256, 248); g.lineTo(282, 204); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#0f172a'; g.font = '26px system-ui,sans-serif'; const pal = f.texto.split(/\s+/); let lin = '', y = 44; const linhas = [];
      pal.forEach((w) => { const t2 = lin ? lin + ' ' + w : w; if (g.measureText(t2).width > 470) { linhas.push(lin); lin = w; } else lin = t2; }); if (lin) linhas.push(lin);
      linhas.slice(0, 6).forEach((l, i) => { g.fillText(i === 5 && linhas.length > 6 ? l + '…' : l, 22, y); y += 31; });
      const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
      if (ref.balao) { ref.balao.material.map.dispose(); ref.balao.material.map = tx; ref.balao.material.needsUpdate = true; }
      else { ref.balao = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); ref.balao.scale.set(0.9, 0.45, 1); ref.balao.renderOrder = 999; ref.balao.userData.semAssar = true; ref.balao.userData.semPick = true; ref.balao.raycast = () => {}; }
      ref.balaoTxt = f.texto;
    }
    if (ref.balao.parent !== ancora.parent) ancora.parent && ancora.parent.add(ref.balao);
    ref.balao.position.set(0, 2.0, 0); ref.balao.visible = true;
  }

  /* ═════════════ perguntas → buscador ═════════════ */
  const PERG = /\?\s*$|^(o que|oque|que |qual|quais|quanto|quantos|quantas|como|onde|quando|quem|por que|porque|pra que|para que|existe|existem|tem como|sabe|voce sabe|me diga|me fala|explique|explica|o robo|qual e)\b/;
  const ehPergunta = (txt) => PERG.test(norm(txt).trim());
  function limpar(t) { return String(t || '').replace(/<[^>]+>/g, ' ').replace(/^\s*Entendimento:\s*\d+%\.\s*/i, '').replace(/\s+/g, ' ').trim(); }
  function responder(o, txt) {
    const SEI = window.SearchEngineInterpreter; if (!SEI || !SEI.responder) return { texto: 'O buscador não está disponível agora.', docs: [] };
    let r = null; try { r = SEI.responder(txt, { origem: 'robo' }); } catch (e) { return { texto: 'O buscador deu erro: ' + e.message, docs: [] }; }
    let texto = limpar(r && r.texto);
    const docs = (r && r.docs) || [];
    if ((!texto || /nao compreendi|não compreendi|nao tenho uma unica|não tenho uma única/i.test(texto)) && docs[0]) texto = (docs[0].titulo ? docs[0].titulo + ': ' : '') + limpar(docs[0].texto);
    if (!texto) texto = 'Não achei a resposta no buscador.';
    const conf = r && r.analise && r.analise.confianca;
    return { texto, docs: docs.slice(0, 3), conf, sugestoes: (r && r.sugestoes) || null };
  }
  function falar(o, texto) {
    FALAS.set(o.id, { texto: texto.length > 230 ? texto.slice(0, 227) + '…' : texto, ate: performance.now() + Math.max(6000, Math.min(20000, texto.length * 70)) });
    const voz = o.tipo === TIPO ? o.vozAjudante366 !== false : !!o.vozAjudante366;
    if (voz && window.speechSynthesis && window.SpeechSynthesisUtterance) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texto.slice(0, 400)); u.lang = 'pt-BR'; u.rate = 1.05; u.pitch = 1.15; speechSynthesis.speak(u); } catch (e) { /* ignora */ } }
  }
  /** chamado pela janela dos robôs (od-robos-programas.js) antes de interpretar como comando; true = era pergunta e foi respondida */
  function pergunta(el, o, txt) {
    if (!ehPergunta(txt)) return false;
    const RP = window.RobosProgramas, r = RP && RP.rtDe ? RP.rtDe(o) : null, R = responder(o, txt);
    if (r && RP.registrar) { RP.registrar(r, '❔ "' + txt + '"'); RP.registrar(r, '💬 ' + R.texto.slice(0, 300)); }
    falar(o, R.texto);
    const D = el && el.querySelector('[data-dir]'); if (D) {
      let box = D.querySelector('.ra366-resp'); if (!box) { box = document.createElement('div'); box.className = 'ra366-resp'; const ref = D.querySelector('[data-cmd]'); const row = ref && ref.closest('.rbRow'); if (row && row.parentNode) row.parentNode.insertBefore(box, row.nextSibling); else D.appendChild(box); }
      const dt = box.closest('details'); if (dt) dt.open = true;
      try { box.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignora */ }
      box.innerHTML = '<div><b>🤖 ' + esc(o.nome || 'Robô') + ':</b> ' + esc(R.texto) + '</div>'
        + (R.docs.length > 1 ? '<div class="mut">Também no buscador: ' + R.docs.slice(1).map((d) => esc(d.titulo || '')).filter(Boolean).join(' · ') + '</div>' : '')
        + '<div style="display:flex;gap:4px;margin-top:4px;flex-wrap:wrap"><button data-ra366="pag">🌐 Ver no buscador</button><button data-ra366="falar">🔊 Falar de novo</button><button data-ra366="fechar">✕</button></div><div data-ra366p></div>';
      box.onclick = (e) => { const b = e.target.closest('[data-ra366]'); if (!b) return; e.stopPropagation(); const a = b.dataset.ra366;
        if (a === 'fechar') box.remove();
        if (a === 'falar') falar(o, R.texto);
        if (a === 'pag') { const p = box.querySelector('[data-ra366p]'); if (p.innerHTML) { p.innerHTML = ''; return; } try { p.innerHTML = '<div class="ra366-pag">' + window.SearchEngineInterpreter.paginaHTML(txt) + '</div>'; } catch (er) { p.textContent = 'Não consegui abrir o buscador.'; } }
      };
    }
    return true;
  }

  /* o campo do "Fazer" também aceita perguntas: o texto de exemplo passa a dizer isso */
  setInterval(() => { document.querySelectorAll('.rbApp [data-cmd]').forEach((i) => { if (i.dataset.ra366) return; i.dataset.ra366 = '1'; i.placeholder = 'Diga o que fazer ou pergunte: arrume a sala · faça os PCs do andar funcionarem · o que é piso tátil? · como ligo o monitor?'; i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = i.closest('.rbRow') && i.closest('.rbRow').querySelector('[data-a="cmd"]'); if (b) b.click(); } }); }); }, 700);

  /* ═════════════ conserto (chamado no passo 1 de "Fazer os PCs funcionarem") ═════════════ */
  function consertar(m, r, q, feito) {
    if (!r || !r.o || r.o.tipo !== TIPO) return;
    const PV = window.PCVideo366, P = window.PCSim; if (!PV || !P) return;
    try { const f = PV.ligarTudo(m, q) || []; f.forEach((x) => feito.push(String(x).replace(/^[^\wÀ-ú]+/, ''))); } catch (e) { /* ignora */ }
    try { const ch0 = P.checkSystemFunctionality(m, q); if (ch0 && (ch0.motivos || []).some((t) => /for[cç]a|tomada/i.test(t))) feito.push('⚠️ não achou tomada livre perto para o cabo de força'); } catch (e) { /* ignora */ }
    /* monitores ligados a este PC: corrige o "sem sinal" pela primeira ação sugerida (mover o cabo / adaptador) */
    try {
      (m.objects || []).filter((mon) => P.classeDe && P.classeDe(mon.tipo) === 'monitor' && P.cabosDe(m, mon.id).some((c) => c.a.obj === q.id || c.b.obj === q.id)).forEach((mon) => {
        const d = PV.diag(m, mon); if (!d || !d.acoes || !d.acoes.length) return; const a = d.acoes.find((x) => /mover|adaptador/i.test(x.rot || '')); if (!a) return;
        try { a.fazer(); feito.push((a.rot || 'corrigiu o vídeo').replace(/^[^\wÀ-ú]+/, '').toLowerCase() + ' (' + (mon.nome || 'monitor') + ')'); } catch (e) { /* ignora */ }
      });
    } catch (e) { /* ignora */ }
    try { const ch = P.checkSystemFunctionality(m, q); const falta = (ch && ch.motivos || []).filter((t) => /falt|sem (placa|mem|disco|cpu|processador)|nenhum/i.test(t)); if (falta.length) feito.push('⚠️ peça faltando: ' + falta.join(' ')); } catch (e) { /* ignora */ }
  }

  /* ═════════════ registro ═════════════ */
  const MOD = {
    padrao: ['Robô ajudante humanoide (branco) — conserta PCs, liga cabos, responde perguntas', 0.55, 0.32, 1.62],
    oficina: ['Robô ajudante humanoide (amarelo de oficina)', 0.55, 0.32, 1.62],
  };
  const DOC = { r: 'Robô ajudante humanoide: anda pelo mapa como os outros robôs, conserta PCs (liga os cabos que faltam, corrige o vídeo sem sinal, liga a fonte e o POWER) e responde perguntas usando o buscador do app.',
    u: 'Selecione o robô › 🤖 Ver e programar. No campo do ▶ Fazer, escreva um comando ("faça os PCs do andar funcionarem") ou uma pergunta ("como ligo o monitor?"). A resposta aparece na janela, no balão acima do robô e, com a voz ligada, falada.' };
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected || !pn.dataset.entityId) return;
      const dono = (window.View3D && View3D._container && View3D._container.contains(pn)) ? View3D : window.MapView, map = dono && dono._map, o = map && (map.objects || []).find((x) => String(x.id) === pn.dataset.entityId);
      const lin0 = pn.querySelector(':scope .ra366-linha'); if (!o || o.tipo !== TIPO) { if (lin0) lin0.remove(); return; } if (lin0) return;
      const lin = document.createElement('div'); lin.className = 'ra366-linha'; lin.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 8px 0;font-size:12px;';
      lin.innerHTML = '<button type="button" class="btn sm" data-v="abrir">🤖 Ver e programar</button><button type="button" class="btn sm secondary" data-v="pcs" title="Vai a cada PC do andar e conserta">💻 Consertar os PCs do andar</button>'
        + '<label title="O robô fala as respostas (voz do navegador, pt-BR)"><input type="checkbox" data-v="voz"' + (o.vozAjudante366 !== false ? ' checked' : '') + '> 🔊 Voz</label>';
      lin.querySelector('[data-v="abrir"]').onclick = () => { try { RobosProgramas.abrirJanela(o.id); } catch (e) { /* ignora */ } };
      lin.querySelector('[data-v="pcs"]').onclick = () => { try { RobosProgramas.executar(o.id, { tipo: 'pcs', escopo: { tipo: 'andar' } }); } catch (e) { /* ignora */ } };
      lin.querySelector('[data-v="voz"]').onchange = (e) => { o.vozAjudante366 = !!e.target.checked; try { dono._saveMap ? dono._saveMap() : DB.saveMap(map); } catch (er) { /* ignora */ } };
      ['pointerdown', 'mousedown', 'keydown'].forEach((t) => lin.addEventListener(t, (e) => e.stopPropagation()));
      const ref = pn.firstElementChild; if (ref && ref.nextSibling) pn.insertBefore(lin, ref.nextSibling); else pn.appendChild(lin);
    });
  }
  setInterval(painel, 600); if (window.AoPainel332) { try { AoPainel332(painel); } catch (e) { /* ignora */ } }

  (function registrar(n) {
    const CC = window.CatalogoCasa; if (!CC || !CC.reg || !window.ObjDet || !window.RobosProgramas) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG[TIPO]) return;
    const modelos = {}; Object.keys(MOD).forEach((k) => { const [rot, w, d, h] = MOD[k]; modelos[k] = { rotulo: rot, w, d, h, semProto353: true, build: (P, c) => build(P, c, k) }; });
    CC.reg(TIPO, { rotulo: 'Robô ajudante humanoide (conserta PCs, responde perguntas)', icone: '🤖', modelos, semEmpilhar: true, naoApoio: true, manterForma: true });
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(TIPO, 'robotica'); } catch (e) { /* ignora */ }
    try { RobosProgramas.TIPOS.add(TIPO); } catch (e) { /* ignora */ }
    try { if (window.ObjDocs && ObjDocs.registrar) ObjDocs.registrar(TIPO, DOC); } catch (e) { /* ignora */ }
  })(0);

  window.RoboAjudante366 = { TIPO, build, estado, responder, pergunta, ehPergunta, falar, consertar, VIVOS, FALAS };
})();
