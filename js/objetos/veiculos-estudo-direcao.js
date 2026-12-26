/* [317ª] "Sobre os objetos do tipo veículo, na sua documentação deve haver o modo estudo também. Uma das explicações deve ser sobre a
   geometria de Ackermann ... refaça com um estilo diferente e com possibilidade de interação com a estrutura, não um simples desenho
   (podendo 'girar o volante' e 'centro próprio de viragem' ir atualizando a posição, toda a estrutura ser móvel, uma versão 3D detalhada
   com todo o mecanismo e articulações podendo 'ver de perto' deve ser construída)."
   window.EstudoDirecao317 — modo estudo dos veículos (carro, ônibus, caminhão, trator, máquina de obra, empilhadeira, motocicleta):
   · 🧭 Planta interativa (estilo prancha técnica): volante arrastável; mecanismo resolvido de verdade (barra de direção ou pinhão e
     cremalheira = quadrilátero articulado, cada manga calculada pelo comprimento fixo da barra); prolongamentos dos braços, eixos das rodas,
     centro instantâneo de viragem (um por roda — onde se encontram, Ackermann perfeito), círculos de viragem, cotas; alças para mover o
     eixo fixo (entre-eixos), a bitola, o braço de direção (ângulo e comprimento) e a planta inteira; "andar" deixando o rastro dos pneus.
   · 🔧 Mecanismo 3D: volante, coluna com 2 juntas cardã, pinhão e cremalheira (ou caixa de direção, braço Pitman e barra de ligação no
     eixo rígido), coifas, barras axiais, terminais (pivôs esféricos), braços, mangas com o eixo do pino-mestre inclinado (KPI e cáster),
     cubo, disco, pinça, rodas e suspensão; órbita/zoom, "ver de perto" de cada articulação, nomes, raio-X.
   · 🏍️ Inclinação (moto) e 💡 Faróis (alto × baixo, linha de corte, regulagem de altura). */
(function () {
  'use strict';
  const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','), f2 = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');

  /* ───── pré-ajustes por tipo (medidas típicas em metros) ───── */
  const PRE = {
    carro: { nome: 'Carro de passeio — pinhão e cremalheira', L: 2.6, b: 1.48, a: 0.14, r: 0.31, tw: 0.2, e: 0.05, ratio: 15, mec: 'cremalheira', dMax: 40, vol: [-0.37, 1.0, 1.3] },
    onibus: { nome: 'Ônibus urbano — eixo rígido, caixa de direção e barra', L: 5.9, b: 2.05, a: 0.26, r: 0.5, tw: 0.28, e: 0.12, ratio: 22, mec: 'barra', dMax: 52, vol: [-0.75, 1.75, -0.9] },
    'caminhao-lixo': { nome: 'Caminhão — eixo rígido, caixa de direção e barra', L: 4.4, b: 2.0, a: 0.25, r: 0.5, tw: 0.28, e: 0.12, ratio: 22, mec: 'barra', dMax: 48, vol: [-0.7, 1.85, -0.5] },
    'maquina-obra': { nome: 'Máquina de obra (eixo dianteiro direcional)', L: 5.0, b: 2.0, a: 0.24, r: 0.65, tw: 0.4, e: 0.14, ratio: 20, mec: 'barra', dMax: 45, vol: [-0.6, 2.0, 1.2] },
    trator: { nome: 'Trator agrícola — eixo dianteiro e barra', L: 2.3, b: 1.55, a: 0.18, r: 0.38, tw: 0.22, e: 0.1, ratio: 18, mec: 'barra', dMax: 50, vol: [0, 1.75, 1.1] },
    empilhadeira: { nome: 'Empilhadeira — direção TRASEIRA (cilindro hidráulico)', L: 1.6, b: 0.92, a: 0.1, jrK: 0.11, r: 0.23, tw: 0.16, e: 0.05, ratio: 10, mec: 'cremalheira', cil: true, tras: true, dMax: 56, vol: [0, 1.35, 0.35] },
    motocicleta: { nome: 'Motocicleta — uma roda dianteira', L: 1.32, b: 0.0, a: 0, r: 0.31, tw: 0.1, e: 0, ratio: 1, moto: true, dMax: 35, vol: [0, 1.0, 1.0] },
  };
  PRE['caminhao'] = PRE['caminhao-lixo'];

  function novoP(tipo) {
    const P = Object.assign({}, PRE[tipo] || PRE.carro); P.tipo = tipo;
    P.beta = P.moto ? 0 : Math.atan((P.b / 2) / P.L);   /* braço apontando para o centro do eixo fixo = Ackermann ideal */
    P.jr = (P.jrK || 0.24) * P.b;   /* meia-largura entre as juntas internas da cremalheira */
    return P;
  }

  /* ───── cinemática (planta: x à direita, y para a frente; eixo fixo em y = 0) ───── */
  const rot = (v, d) => { const c = Math.cos(d), n = Math.sin(d); return [v[0] * c - v[1] * n, v[0] * n + v[1] * c]; };
  const sgnS = (P) => (P.tras ? -1 : 1);
  const kp = (P, lado) => [lado * P.b / 2, sgnS(P) * P.L];   /* pino-mestre (lado −1 esquerdo, +1 direito) */
  const armV = (P, lado, d) => rot([-lado * Math.sin(P.beta) * P.a, -sgnS(P) * Math.cos(P.beta) * P.a], d);
  const ponta = (P, lado, d) => { const K = kp(P, lado), v = armV(P, lado, d); return [K[0] + v[0], K[1] + v[1]]; };
  const centroRoda = (P, lado, d) => { const K = kp(P, lado), v = rot([lado * P.e, 0], d); return [K[0] + v[0], K[1] + v[1]]; };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  /** ângulo da manga tal que |ponta − Q| = t; a raiz mais próxima de `perto` (continuidade) */
  function resolverManga(P, lado, Q, t, perto) {
    const f = (d) => dist(ponta(P, lado, d), Q) - t;
    let melhor = null, dAnt = -1.55, fAnt = f(dAnt);
    for (let d = -1.55 + 0.01; d <= 1.55; d += 0.01) {
      const fd = f(d);
      if (fAnt === 0 || fAnt * fd < 0) {
        let lo = dAnt, hi = d, flo = fAnt; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) hi = m; else { lo = m; flo = fm; } }
        const r = (lo + hi) / 2; if (melhor == null || Math.abs(r - perto) < Math.abs(melhor - perto)) melhor = r;
      }
      dAnt = d; fAnt = fd;
    }
    return melhor;
  }
  /** resolve o mecanismo para o ângulo do volante θ (rad; + = esquerda). Devolve null se o mecanismo travaria (fora do curso). */
  function resolver(P, th, ant) {
    const s = sgnS(P), A = ant || { dL: 0, dR: 0 };
    if (P.moto) { const d = th; return { dL: d, dR: d, d: d, u: 0, ok: Math.abs(d) <= P.dMax * D2R }; }
    if (P.mec === 'ideal') {   /* [317ª] "gif da sistemática da geometria Ackermann": ângulos pela fórmula pura (sem mecanismo), até ~90° na roda interna */
      const di = s * th / P.ratio; if (Math.abs(di) < 1e-6) return { dL: 0, dR: 0, u: 0, ok: true, ideal: true, yr: s * P.L - s * P.a * Math.cos(P.beta) };
      const inn = di > 0 ? -1 : 1, out = -inn;   /* esquerda: roda interna = esquerda */
      if (Math.abs(di) > 89.9 * D2R) return null;
      const Ci = centroRoda(P, inn, di), X = Ci[0] - Ci[1] * Math.cos(di) / Math.sin(di);
      let d = di; for (let i = 0; i < 8; i++) { const Co = centroRoda(P, out, d); d = Math.atan2(Co[1], Co[0] - X); if (d < -Math.PI / 2) d += Math.PI; if (d > Math.PI / 2) d -= Math.PI; }   /* o eixo da roda é paralelo ao raio */
      const rp = P.a * Math.cos(P.beta) / P.ratio, yr = s * P.L - s * P.a * Math.cos(P.beta);
      return inn < 0 ? { dL: di, dR: d, u: th * rp, ok: true, ideal: true, yr } : { dL: d, dR: di, u: th * rp, ok: true, ideal: true, yr };
    }
    if (P.mec === 'barra') {
      const dL = s * th / P.ratio, T0 = dist(ponta(P, -1, 0), ponta(P, 1, 0));
      const dR = resolverManga(P, 1, ponta(P, -1, dL), T0, A.dR);
      if (dR == null) return null;
      return { dL, dR, u: 0, ok: true };
    }
    const rp = P.a * Math.cos(P.beta) / P.ratio, u = th * rp, yr = s * P.L - s * P.a * Math.cos(P.beta);
    const tL = (P.b / 2 - P.a * Math.sin(P.beta)) - P.jr;
    const dL = resolverManga(P, -1, [-P.jr + u, yr], tL, A.dL), dR = resolverManga(P, 1, [P.jr + u, yr], tL, A.dR);
    if (dL == null || dR == null) return null;
    return { dL, dR, u, rp, yr, tL, ok: true };
  }
  /** maior ângulo de volante (graus) que o mecanismo alcança antes do batente ou de travar (quadrilátero alinhado) */
  function limiteVol(P) {
    if (P.moto) return P.dMax; if (P.mec === 'ideal') return Math.floor(P.ratio * 89.9);
    let prev = resolver(P, 0), g = 0; for (; g <= 1500; g += 5) { const R = resolver(P, (g + 5) * D2R, prev); if (!R || Math.max(Math.abs(R.dL), Math.abs(R.dR)) > P.dMax * D2R) break; prev = R; }
    return g;
  }
  /** ponto onde o eixo da roda (perpendicular à banda) cruza a linha do eixo fixo (y = 0) */
  function cruzaEixo(P, lado, d) {
    if (Math.abs(Math.sin(d)) < 1e-4) return null;
    const C = P.moto ? [0, P.L] : centroRoda(P, lado, d);
    return C[0] - C[1] * Math.cos(d) / Math.sin(d);
  }
  function analisar(P, R) {
    if (!R) return null;
    if (P.moto) { const X = cruzaEixo(P, 0, R.d); return { XL: X, XR: X, Xc: X, erro: 0 }; }
    const XL = cruzaEixo(P, -1, R.dL), XR = cruzaEixo(P, 1, R.dR);
    if (XL == null || XR == null) return { XL, XR, Xc: null, erro: 0 };
    const Xc = (XL + XR) / 2;
    const esq = Xc < 0, di = Math.abs(esq ? R.dL : R.dR), dout = Math.abs(esq ? R.dR : R.dL);
    const cotI = 1 / Math.tan(di), dIdeal = Math.atan(1 / (cotI + P.b / P.L));
    const pct = Math.abs(di - dIdeal) < 1e-5 ? 100 : (di - dout) / (di - dIdeal) * 100;
    const Cext = centroRoda(P, esq ? 1 : -1, esq ? R.dR : R.dL);
    return { XL, XR, Xc, erro: Math.abs(XL - XR), di, dout, dIdeal, pct, raioEixo: Math.abs(Xc), raioExt: Math.hypot(Cext[0] - Xc, Cext[1]) + P.tw / 2 };
  }

  /* ───── estilo ───── */
  function css() {
    if (document.getElementById('dir317-css')) return;
    const s = document.createElement('style'); s.id = 'dir317-css';
    s.textContent = '.dirE{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10500;width:min(1000px,97vw);max-height:95vh;overflow:auto;background:#0b1e3a;color:#e0f2fe;border:1px solid #1e4b7a;border-radius:12px;box-shadow:0 14px 44px rgba(0,0,0,.55);font:13px system-ui}'
      + '.dirE .cab{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #1e4b7a;cursor:move;background:#0a1830}.dirE .cab b{flex:1}'
      + '.dirE .palco{position:relative;width:100%;aspect-ratio:16/8.4;background:#0b2545;overflow:hidden;touch-action:none}.dirE .palco canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
      + '.dirE .ctl{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:7px 12px}.dirE .abas{border-bottom:1px solid #1e4b7a}.dirE .abas button.on{background:#0284c7;color:#fff;border-color:#38bdf8}'
      + '.dirE label{display:inline-flex;align-items:center;gap:5px;margin:0;width:auto}.dirE select{width:auto!important;max-width:100%;display:inline-block}.dirE input[type=range]{width:auto}.dirE button,.dirE select,.dirE input[type=number]{font:inherit;background:#12305a;color:#e0f2fe;border:1px solid #2d5f94;border-radius:6px;padding:3px 8px;cursor:pointer}.dirE button:hover{border-color:#7dd3fc}.dirE button.on{background:#0369a1}'
      + '.dirE .txt{padding:6px 14px 14px;line-height:1.55}.dirE .txt h4{margin:10px 0 4px;color:#7dd3fc}.dirE .txt code{background:#12305a;padding:1px 5px;border-radius:4px}'
      + '.dirE .rot{background:#12305a;border-radius:8px;padding:8px 12px;margin:6px 12px}.dirE .rot[hidden]{display:none}'
      + '.dirE .rot3d{position:absolute;pointer-events:auto;cursor:pointer;font:11px system-ui;color:#0b1e3a;background:rgba(250,204,21,.92);padding:1px 6px;border-radius:9px;white-space:nowrap;transform:translate(-50%,-130%)}'
      + '.dirE .info3d{position:absolute;left:10px;bottom:10px;max-width:46%;background:rgba(10,24,48,.86);border:1px solid #2d5f94;border-radius:8px;padding:6px 9px;font-size:12px;line-height:1.45}.dirE .info3d:empty{display:none}'
      + '.dirE .perto{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:4px;max-height:calc(100% - 16px);overflow:auto}.dirE .perto button{font-size:11px;padding:2px 7px;text-align:left;background:rgba(18,48,90,.88)}'
      + '@media (max-width:620px){.dirE .palco{aspect-ratio:4/3.4}.dirE .perto{display:none}.dirE .info3d{max-width:90%}}';
    document.head.appendChild(s);
  }
  function falar(txt, on) { try { if (!on || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; const v = speechSynthesis.getVoices().find((x) => /^pt/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { /* ignora */ } }

  /* ════════════════ JANELA ════════════════ */
  let J = null;
  function abrir(opc) {
    const o = opc || {}; if (J) J.fechar();
    css();
    const tipo = PRE[o.tipo] ? o.tipo : 'carro', P = novoP(tipo);
    const el = document.createElement('div'); el.className = 'dirE';
    const opTipos = Object.keys(PRE).filter((k) => k !== 'caminhao').map((k) => '<option value="' + k + '"' + (k === tipo ? ' selected' : '') + '>' + esc(PRE[k].nome) + '</option>').join('');
    el.innerHTML = '<div class="cab"><b>🔬 Direção e geometria de Ackermann — modo estudo</b><label title="Lê os passos do roteiro em voz alta"><input type="checkbox" data-a="voz"' + (o.voz ? ' checked' : '') + '> voz</label><button data-a="x" title="Fechar (Esc)">✕</button></div>'
      + '<div class="ctl abas"><button data-vista="2d" class="on" title="Planta técnica interativa: gire o volante, arraste as alças">🧭 Planta interativa</button><button data-vista="3d" title="O mecanismo completo em 3D, com todas as articulações">🔧 Mecanismo 3D</button><button data-vista="moto" title="Por que a moto inclina na curva">🏍️ Inclinação</button><button data-vista="farol" title="Farol alto × baixo: alcance, linha de corte e regulagem">💡 Faróis</button>'
      + '<select data-a="tipo" title="Veículo (medidas típicas)">' + opTipos + '</select><button data-a="rot" title="Roteiro guiado, passo a passo">▶ Roteiro guiado</button></div>'
      + '<div class="palco"><canvas data-c="2d"></canvas><div data-c="3d" style="position:absolute;inset:0;display:none"><div class="perto"></div><div class="info3d"></div></div></div>'
      + '<div class="rot" data-rot hidden></div>'
      + '<div class="ctl" data-ctl="2d"><label title="Ângulo do volante (+ = esquerda)">🛞 Volante <input type="range" data-a="vol" min="-540" max="540" step="1" value="0" style="width:200px"> <span data-v="vol">0°</span></label>'
      + '<button data-a="auto" title="Gira o volante de um lado ao outro, devagar">↔ Automático</button><button data-a="andar" title="O veículo anda em volta do centro de viragem deixando o rastro dos pneus">🚗 Andar</button><button data-a="zerar" title="Volta à posição inicial e apaga os rastros">⟲</button>'
      + '<label title="Mecanismo de direção">Mecanismo <select data-a="mec"><option value="cremalheira">pinhão e cremalheira</option><option value="barra">barra de direção (eixo rígido)</option><option value="ideal">ideal — fórmula pura (arraste o centro)</option></select></label>'
      + '<label title="Geometria dos braços">Braços <select data-a="geo"><option value="ideal">Ackermann (para o centro do eixo fixo)</option><option value="paralelo">paralelos (0 %)</option><option value="anti">anti-Ackermann</option><option value="livre">livre (arraste a alça)</option></select></label>'
      + '<label><input type="checkbox" data-a="linhas" checked> linhas</label><label><input type="checkbox" data-a="circ" checked> círculos</label><label><input type="checkbox" data-a="cotas" checked> cotas</label>'
      + '<span data-v="dica" style="opacity:.75;font-size:12px">arraste o volante, as alças ◻ e a planta; roda do mouse = zoom</span></div>'
      + '<div class="ctl abas" data-abas><button data-aba="oque" class="on">O que é</button><button data-aba="conta">A conta</button><button data-aba="pratica">Na prática</button><button data-aba="pecas">As peças</button><button data-aba="hist">História</button><button data-aba="app">No app</button></div>'
      + '<div class="txt" data-txt></div>';
    document.body.appendChild(el);
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cab')); } catch (e) { /* ignora */ }
    const st = { P, th: 0, R: resolver(P, 0), voz: !!o.voz, vista: '2d', auto: false, tAuto: 0, andar: false, pose: { x: 0, y: 0, h: 0 }, rastros: [[], [], [], []], cam: { x: 0, y: 0, z: 0 }, linhas: true, circ: true, cotas: true, geo: 'ideal', drag: null, hover: null, destaque: null, iRot: -1, tRot: 0, moto: { v: 40, R: 30 }, farol: { h: 0.65, incl: 1.0, carga: 0, alto: false } };
    J = { el, st, fechar: null };
    const cv = el.querySelector('[data-c="2d"]'), g = cv.getContext('2d'), palco = el.querySelector('.palco'), box3 = el.querySelector('[data-c="3d"]');
    /* [318ª] "ao pressionar o botão do meio do mouse está executando as duas ações: mover o mapa e dar scroll ao mesmo tempo": no desenho o botão do
       meio só move (arrasta); a rolagem automática do navegador e o clique do meio ficam bloqueados ali; a roda só dá zoom */
    ['mousedown', 'auxclick'].forEach((tp) => palco.addEventListener(tp, (e) => { if (e.button === 1) { e.preventDefault(); } }, { passive: false }));
    palco.addEventListener('wheel', (e) => { e.preventDefault(); }, { passive: false });
    st.enquadrar = () => { st.cam = null; };
    /* ── volante (graus) ── */
    const setVol = (graus, src) => {
      const lim = st.limV || 900; graus = Math.max(-lim, Math.min(lim, graus));
      const th = graus * D2R, R = resolver(st.P, th, st.R);
      const dLim = (st.P.mec === 'ideal' ? 89.9 : st.P.dMax) * D2R;
      if (!R || Math.max(Math.abs(R.dL), Math.abs(R.dR)) > dLim * 1.001) return false;   /* batente: o mecanismo não passa daqui */
      st.th = th; st.R = R;
      const sl = el.querySelector('[data-a="vol"]'); if (src !== 'slider') sl.value = String(Math.round(graus));
      el.querySelector('[data-v="vol"]').textContent = Math.round(graus) + '°';
      return true;
    };
    st.setVol = setVol;
    const aplicarGeo = () => {
      const P2 = st.P; if (P2.moto) return;
      const ideal = Math.atan((P2.b / 2) / P2.L);
      if (st.geo === 'ideal') P2.beta = ideal; else if (st.geo === 'paralelo') P2.beta = 0; else if (st.geo === 'anti') P2.beta = -ideal * 0.8;
      st.R = resolver(P2, 0); st.limV = limiteVol(P2); const sl = el.querySelector('[data-a="vol"]'); sl.min = String(-st.limV); sl.max = String(st.limV); const g0 = st.th * R2D; st.th = 0; if (!setVol(g0)) setVol(0);
    };
    const trocarTipo = (t) => {
      st.P = novoP(t); el.querySelector('[data-a="mec"]').value = st.P.mec; el.querySelector('[data-a="mec"]').disabled = !!st.P.moto || !!st.P.cil;
      st.limV = limiteVol(st.P); el.querySelector('[data-a="vol"]').min = String(-st.limV); el.querySelector('[data-a="vol"]').max = String(st.limV);
      st.geo = 'ideal'; el.querySelector('[data-a="geo"]').value = 'ideal'; el.querySelector('[data-a="geo"]').disabled = !!st.P.moto;
      st.th = 0; st.R = resolver(st.P, 0); setVol(0); zerar(); if (J.m3) J.m3.reconstruir();
    };
    const zerar = () => { st.pose = { x: 0, y: 0, h: 0 }; st.rastros = [[], [], [], []]; st.cam = null; };
    el.querySelector('[data-a="tipo"]').onchange = (e) => trocarTipo(e.target.value);
    el.querySelector('[data-a="vol"]').oninput = (e) => { st.auto = false; setVol(+e.target.value, 'slider'); };
    el.querySelector('[data-a="auto"]').onclick = (e) => { st.auto = !st.auto; e.target.classList.toggle('on', st.auto); };
    el.querySelector('[data-a="andar"]').onclick = (e) => { st.andar = !st.andar; e.target.classList.toggle('on', st.andar); e.target.textContent = st.andar ? '⏸ Parar' : '🚗 Andar'; };
    el.querySelector('[data-a="zerar"]').onclick = () => { st.auto = false; el.querySelector('[data-a="auto"]').classList.remove('on'); setVol(0); zerar(); };
    el.querySelector('[data-a="mec"]').onchange = (e) => { st.P.mec = e.target.value; const sl = el.querySelector('[data-a="vol"]'); st.limV = limiteVol(st.P); sl.min = String(-st.limV); sl.max = String(st.limV); aplicarGeo(); if (J.m3) J.m3.reconstruir(); };
    el.querySelector('[data-a="geo"]').onchange = (e) => { st.geo = e.target.value; aplicarGeo(); if (J.m3) J.m3.reconstruir(); };
    ['linhas', 'circ', 'cotas'].forEach((k) => { el.querySelector('[data-a="' + k + '"]').onchange = (e) => { st[k] = e.target.checked; }; });
    el.querySelector('[data-a="voz"]').onchange = (e) => { st.voz = e.target.checked; if (!st.voz) try { speechSynthesis.cancel(); } catch (er) { /* ignora */ } };
    /* ── abas de texto ── */
    const txt = el.querySelector('[data-txt]');
    const aba = (k) => { el.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); Estudo320.guardarAba(txt, k, () => { txt.innerHTML = TXT[k] || ''; }); };
    el.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => aba(b.dataset.aba); });
    aba(o.aba || 'oque');
    /* ── vistas ── */
    const vista = (v) => {
      st.vista = v; el.querySelectorAll('[data-vista]').forEach((b) => b.classList.toggle('on', b.dataset.vista === v));
      cv.style.display = v === '3d' ? 'none' : 'block'; box3.style.display = v === '3d' ? 'block' : 'none';
      el.querySelector('[data-ctl="2d"]').style.display = (v === '2d' || v === '3d') ? 'flex' : 'none';
      ['andar', 'linhas', 'circ', 'cotas'].forEach((k) => { const i = el.querySelector('[data-a="' + k + '"]'); const lb = i.closest('label') || i; lb.style.display = v === '3d' ? 'none' : ''; });
      if (v === '3d') abrir3D(J, box3).catch((er) => { box3.querySelector('.info3d').textContent = '3D indisponível: ' + (er && er.message); });
      if (v === 'moto' || v === 'farol') ctlExtra(v); else { const x = el.querySelector('[data-ctl="extra"]'); if (x) x.remove(); }
      if (v === 'moto') aba('moto'); else if (v === 'farol') aba('farol');
    };
    st.vistaFn = vista;
    el.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => vista(b.dataset.vista); });
    const ctlExtra = (v) => {
      let x = el.querySelector('[data-ctl="extra"]'); if (x) x.remove(); x = document.createElement('div'); x.className = 'ctl'; x.dataset.ctl = 'extra';
      if (v === 'moto') x.innerHTML = '<label>Velocidade <input type="range" min="5" max="160" value="' + st.moto.v + '" data-m="v"> <span data-mv="v"></span></label><label>Raio da curva <input type="range" min="5" max="300" value="' + st.moto.R + '" data-m="R"> <span data-mv="R"></span></label>';
      else x.innerHTML = '<button data-f="alto" class="' + (st.farol.alto ? 'on' : '') + '">' + (st.farol.alto ? '🔆 Farol alto' : '🔅 Farol baixo') + '</button><label>Altura do farol <input type="range" min="0.5" max="1.4" step="0.01" value="' + st.farol.h + '" data-m="h"> <span data-mv="h"></span></label><label>Inclinação inicial <input type="range" min="0" max="3" step="0.1" value="' + st.farol.incl + '" data-m="incl"> <span data-mv="incl"></span></label><label title="Peso no porta-malas levanta a frente">Carga atrás <input type="range" min="0" max="1" step="0.05" value="' + st.farol.carga + '" data-m="carga"> <span data-mv="carga"></span></label>';
      el.querySelector('[data-ctl="2d"]').insertAdjacentElement('afterend', x);
      const upd = () => {
        x.querySelectorAll('[data-m]').forEach((i) => { const k = i.dataset.m, tgt = v === 'moto' ? st.moto : st.farol; tgt[k] = +i.value; const sp = x.querySelector('[data-mv="' + k + '"]');
          sp.textContent = k === 'v' ? i.value + ' km/h' : k === 'R' ? i.value + ' m' : k === 'h' ? f2(+i.value) + ' m' : k === 'incl' ? f1(+i.value) + ' %' : Math.round(+i.value * 100) + ' %'; });
      };
      x.querySelectorAll('[data-m]').forEach((i) => { i.oninput = upd; }); upd();
      const bf = x.querySelector('[data-f]'); if (bf) bf.onclick = () => { st.farol.alto = !st.farol.alto; bf.classList.toggle('on', st.farol.alto); bf.textContent = st.farol.alto ? '🔆 Farol alto' : '🔅 Farol baixo'; };
    };
    /* ── roteiro guiado ── */
    const rotEl = el.querySelector('[data-rot]');
    const passoRot = (i) => {
      /* [375ª I] roteiro que pausa e continua (js/roteiro-pausavel-375.js) */
      if (i >= ROTEIRO.length || i < 0) { Roteiro375.cancelar(st); st.iRot = -1; st.destaque = null; rotEl.hidden = true; return; }
      st.iRot = i; const R = ROTEIRO[i]; st.destaque = R.parte || null; rotEl.hidden = false;
      rotEl.innerHTML = '<b>' + (i + 1) + '/' + ROTEIRO.length + '</b> ' + R.t + ' <button data-a="prox">Próximo ▶</button> <button data-a="fimrot">■</button>';
      rotEl.querySelector('[data-a="prox"]').onclick = () => passoRot(i + 1); rotEl.querySelector('[data-a="fimrot"]').onclick = () => { try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } passoRot(-1); };
      try { R.acao && R.acao(st, J); } catch (e) { /* ignora */ }
      falar(R.t.replace(/<[^>]+>/g, ''), st.voz); Roteiro375.agendar(st, () => passoRot(i + 1), Math.max(8000, R.t.length * 70));
    };
    Roteiro375.ligar(st, { topo: el.querySelector('[data-a="rot"]'), barra: rotEl, comecar: () => passoRot(0), encerrar: () => passoRot(-1) });
    if (o.roteiro) setTimeout(() => passoRot(0), 300);
    /* ── interação na planta ── */
    const ptr = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', (e) => {
      if (st.vista === 'moto' || st.vista === 'farol') return;
      const p = ptr(e), h = alcaHit(st, p); cv.setPointerCapture(e.pointerId);
      st.drag = h ? { tipo: h.k, p0: p, ang0: h.ang0, th0: st.th } : { tipo: 'pan', p0: p, cam0: Object.assign({}, st.cam) };
      if (h && h.k !== 'volante' && st.cam) st.cam.auto = false;
      if (h && h.k === 'volante') { st.auto = false; el.querySelector('[data-a="auto"]').classList.remove('on'); }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = ptr(e);
      if (!st.drag) { const h = (st.vista === '2d') ? alcaHit(st, p) : null; st.hover = h ? h.k : null; cv.style.cursor = h ? (h.k === 'volante' ? 'grab' : 'move') : 'default'; return; }
      arrastar(st, p);
    });
    const solta = () => { st.drag = null; };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    cv.addEventListener('wheel', (e) => { if (st.vista !== '2d' || !st.cam) return; e.preventDefault(); st.cam.auto = false; const k = e.deltaY > 0 ? 1 / 1.12 : 1.12; st.cam.z = Math.max(4, Math.min(600, st.cam.z * k)); }, { passive: false });
    /* ── laço ── */
    let raf = 0, t0 = performance.now();
    const quadro = () => {
      const agora = performance.now(), dt = Math.min(0.1, (agora - t0) / 1000); t0 = agora;
      if (st.auto && st.P.mec === 'ideal') { st.tAuto += dt; const k = 0.5 - 0.5 * Math.cos(st.tAuto * 0.35); setVol(-st.P.ratio * 89.5 * Math.pow(k, 2.2)); }   /* como no gif: o centro vem do infinito até a roda interna */
      else if (st.auto) { st.tAuto += dt; const lim = (st.limV || 400) * 0.97; if (!setVol(Math.sin(st.tAuto * 0.6) * lim)) setVol(Math.sin(st.tAuto * 0.6) * lim * 0.8); }
      if (st.andar) mover(st, dt);
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(300, Math.round(r.width * dpr)), H = Math.max(200, Math.round(r.height * dpr));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; st.cam = null; }
      if (st.vista === '2d') desenhar2D(g, W, H, st);
      else if (st.vista === 'moto') desenharMoto(g, W, H, st, agora / 1000);
      else if (st.vista === 'farol') desenharFarol(g, W, H, st);
      if (st.vista === '3d' && J.m3) J.m3.quadro(dt);
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
    document.addEventListener('keydown', tecla, true);
    const fechar = () => { cancelAnimationFrame(raf); Roteiro375.cancelar(st); document.removeEventListener('keydown', tecla, true); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } if (J && J.m3) J.m3.dispose(); el.remove(); if (J && J.el === el) J = null; };
    J.fechar = fechar;
    el.querySelector('[data-a="x"]').onclick = fechar;
    trocarTipo(tipo);
    if (o.vista && o.vista !== '2d') vista(o.vista);
    return el;
  }

  /* ════════════════ PLANTA 2D (prancha técnica) ════════════════ */
  function cam2D(st, W, H) {
    /* enquadramento automático (até o usuário arrastar/dar zoom): o veículo e, se estiver a até 16 m, o centro de viragem */
    const P = st.P, an = analisar(P, st.R), s = sgnS(P);
    const largura = Math.max(P.b + 2 * P.r + 1.2, 3), altura = P.L + 2 * P.r + 2.2;
    let xMin = -largura / 2, xMax = largura / 2;
    if (an && an.Xc != null && isFinite(an.Xc) && Math.abs(an.Xc) < 16 && !(st.pose.h || st.pose.x || st.pose.y)) { xMin = Math.min(xMin, an.Xc - 1); xMax = Math.max(xMax, an.Xc + 1); }
    const z = Math.min(W / ((xMax - xMin) * 1.25), H / (altura * 1.12)), alvo = { x: (xMin + xMax) / 2, y: s * P.L / 2 - s * 0.15, z };
    if (!st.cam) { st.cam = Object.assign({ auto: true }, alvo); return st.cam; }
    if (st.cam.auto) { const k = 0.15; st.cam.x += (alvo.x - st.cam.x) * k; st.cam.y += (alvo.y - st.cam.y) * k; st.cam.z += (alvo.z - st.cam.z) * k; }
    return st.cam;
  }
  /* veículo → mundo (pose ao andar) */
  const vm = (st, p) => { const q = rot(p, st.pose.h); return [q[0] + st.pose.x, q[1] + st.pose.y]; };
  const mv = (st, p) => rot([p[0] - st.pose.x, p[1] - st.pose.y], -st.pose.h);
  const sc = (st, W, H, p) => { const c = st.cam; return [W / 2 + (p[0] - c.x) * c.z, H / 2 - (p[1] - c.y) * c.z]; };
  const scV = (st, W, H, p) => sc(st, W, H, vm(st, p));
  const inv = (st, W, H, q) => { const c = st.cam; return [(q[0] - W / 2) / c.z + c.x, -(q[1] - H / 2) / c.z + c.y]; };
  function volGeo(W, H) { const R = Math.min(W, H) * 0.12; return { x: W - R - 24, y: H - R - 30, R }; }
  function alcas(st, W, H) {
    const P = st.P, out = [];
    const vg = volGeo(W, H); out.push({ k: 'volante', p: [vg.x, vg.y], r: vg.R });
    if (P.moto || st.pose.h !== 0 || st.pose.x !== 0 || st.pose.y !== 0) return out;
    out.push({ k: 'eixo', p: scV(st, W, H, [0, 0]), r: 9 });
    out.push({ k: 'bitola', p: scV(st, W, H, kp(P, 1)), r: 9 });
    out.push({ k: 'braco', p: scV(st, W, H, ponta(P, -1, st.R ? st.R.dL : 0)), r: 9 });
    if (P.mec === 'ideal') { const an = analisar(P, st.R), X = an && an.Xc != null && isFinite(an.Xc) && Math.abs(an.Xc) < 300 ? an.Xc : (P.b / 2 + 6); out.unshift({ k: 'centro', p: scV(st, W, H, [X, 0]), r: 11 }); }
    return out;
  }
  function alcaHit(st, p) {
    const cv = J && J.el.querySelector('[data-c="2d"]'); if (!cv || !st.cam) return null;
    const A = alcas(st, cv.width, cv.height);
    for (const a of A) { const d = Math.hypot(p[0] - a.p[0], p[1] - a.p[1]); if (d <= a.r + 6) return { k: a.k, ang0: Math.atan2(p[1] - a.p[1], p[0] - a.p[0]) }; }
    return null;
  }
  function arrastar(st, p) {
    const cv = J.el.querySelector('[data-c="2d"]'), W = cv.width, H = cv.height, D = st.drag, P = st.P;
    if (D.tipo === 'pan') { st.cam.auto = false; st.cam.x = D.cam0.x - (p[0] - D.p0[0]) / st.cam.z; st.cam.y = D.cam0.y + (p[1] - D.p0[1]) / st.cam.z; return; }
    if (D.tipo === 'volante') {
      const vg = volGeo(W, H), a = Math.atan2(p[1] - vg.y, p[0] - vg.x); let da = a - D.ang0; da = Math.atan2(Math.sin(da), Math.cos(da));
      D.ang0 = a; st.setVol((st.th - da) * R2D); return;   /* tela: y para baixo → sentido anti-horário visual = esquerda */
    }
    const w = mv(st, inv(st, W, H, p)), s = sgnS(P);
    if (D.tipo === 'centro') {   /* [317ª] modo ideal: arrastar o centro de viragem ao longo do eixo fixo; os ângulos saem da fórmula */
      let X = w[0]; if (Math.abs(X) < 0.02) X = 0.02 * Math.sign(X || 1);
      const inn = X < 0 ? -1 : 1, fix = (d) => (d < -Math.PI / 2 ? d + Math.PI : d > Math.PI / 2 ? d - Math.PI : d);
      let di = fix(Math.atan2(kp(P, inn)[1], kp(P, inn)[0] - X));
      for (let i = 0; i < 6; i++) { const C2 = centroRoda(P, inn, di); di = fix(Math.atan2(C2[1], C2[0] - X)); }
      st.auto = false; st.setVol(Math.max(-89.8, Math.min(89.8, di * R2D)) * P.ratio * s); return;
    }
    if (D.tipo === 'eixo') {   /* move o eixo fixo: muda o entre-eixos (a planta inteira se reorganiza) */
      const L = Math.max(0.8, Math.min(12, s * (s * P.L - w[1]))); const dy = P.L - L; P.L = L; st.pose.y = 0; st.cam.y -= s * dy * 0;
      if (st.geo === 'ideal' || st.geo === 'anti') { const id = Math.atan((P.b / 2) / P.L); P.beta = st.geo === 'ideal' ? id : -0.8 * id; }
    } else if (D.tipo === 'bitola') {
      P.b = Math.max(0.5, Math.min(3, 2 * Math.abs(w[0]))); P.jr = 0.24 * P.b;
      if (st.geo === 'ideal' || st.geo === 'anti') { const id = Math.atan((P.b / 2) / P.L); P.beta = st.geo === 'ideal' ? id : -0.8 * id; }
    } else if (D.tipo === 'braco') {
      const K = kp(P, -1), v = rot([w[0] - K[0], w[1] - K[1]], -(st.R ? st.R.dL : 0));
      P.a = Math.max(0.05, Math.min(0.5, Math.hypot(v[0], v[1]))); P.beta = Math.max(-0.6, Math.min(0.6, Math.atan2(v[0], -s * v[1])));
      st.geo = 'livre'; J.el.querySelector('[data-a="geo"]').value = 'livre';
    }
    const g0 = st.th * R2D; st.R = resolver(P, 0); st.limV = limiteVol(P); st.th = 0; if (!st.setVol(g0)) st.setVol(0);
    if (J.m3) J.m3.reconstruir();
  }
  function mover(st, dt) {
    const P = st.P, an = analisar(P, st.R), v = 2.2 * Math.max(1, P.L / 2.6);
    let w = 0; if (an && an.Xc != null && isFinite(an.Xc)) w = -v / an.Xc; if (P.tras) w = -v / (an && an.Xc ? an.Xc : 1e9);
    if (an && an.Xc == null) w = 0;
    st.pose.h += w * dt; const f = rot([0, v * dt], st.pose.h); st.pose.x += f[0]; st.pose.y += f[1];
    const rodas = P.moto ? [[0, 0], [0, P.L]] : [[-P.b / 2 - P.e, 0], [P.b / 2 + P.e, 0], centroRoda(P, -1, st.R.dL), centroRoda(P, 1, st.R.dR)];
    rodas.forEach((p, i) => { const tr = st.rastros[i]; tr.push(vm(st, p)); if (tr.length > 1800) tr.shift(); });
  }
  function desenhar2D(g, W, H, st) {
    const P = st.P, R = st.R; cam2D(st, W, H); const z = st.cam.z, dpr = W / Math.max(1, g.canvas.getBoundingClientRect().width || W);
    const S = (p) => scV(st, W, H, p);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b2545'; g.fillRect(0, 0, W, H);
    /* grade da prancha: 0,1 / 1 / 5 m */
    const passo = z > 160 ? 0.1 : z > 40 ? 0.5 : z > 12 ? 1 : 5, x0 = inv(st, W, H, [0, 0]), x1 = inv(st, W, H, [W, H]);
    for (const [pp, cor] of [[passo, 'rgba(125,211,252,.07)'], [passo * 10, 'rgba(125,211,252,.16)']]) {
      g.strokeStyle = cor; g.lineWidth = 1; g.beginPath();
      for (let x = Math.floor(x0[0] / pp) * pp; x <= x1[0]; x += pp) { const q = sc(st, W, H, [x, 0]); g.moveTo(q[0], 0); g.lineTo(q[0], H); }
      for (let y = Math.floor(x1[1] / pp) * pp; y <= x0[1]; y += pp) { const q = sc(st, W, H, [0, y]); g.moveTo(0, q[1]); g.lineTo(W, q[1]); }
      g.stroke();
    }
    const fs = Math.round(12 * dpr);
    g.font = fs + 'px ui-monospace,Consolas,monospace';
    /* [317ª] régua do eixo fixo em mm (como no gif enviado): marcas a cada 100 mm, números a cada 1000/2000 mm */
    if (st.cotas && !(st.pose.h || st.pose.x || st.pose.y)) {
      const pm = z > 60 ? 0.1 : 0.5, pn = z > 60 ? 1 : z > 15 ? 2 : 5, xa = x0[0], xb = x1[0];
      g.strokeStyle = 'rgba(224,242,254,.7)'; g.fillStyle = 'rgba(224,242,254,.75)'; g.lineWidth = 1 * dpr; g.textAlign = 'center';
      for (let i = Math.ceil(xa / pm); i * pm <= xb; i++) { const x = i * pm, q = sc(st, W, H, [x, 0]), major = Math.abs(x / pn - Math.round(x / pn)) < 1e-6; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] + (major ? 9 : 4) * dpr); g.stroke(); if (major) g.fillText(Math.round(x * 1000) + '', q[0], q[1] + 22 * dpr); }
      const q0 = sc(st, W, H, [x0[0], 0]); g.textAlign = 'left'; g.fillText('x (mm, a partir do centro do eixo ' + (P.tras ? 'dianteiro' : 'traseiro') + ')', q0[0] + 8 * dpr, q0[1] + 38 * dpr);
    }
    /* rastros */
    const coresR = ['#38bdf8', '#38bdf8', '#f472b6', '#f472b6'];
    st.rastros.forEach((tr, i) => { if (tr.length < 2) return; g.strokeStyle = coresR[i]; g.globalAlpha = 0.75; g.lineWidth = 2 * dpr; g.beginPath(); tr.forEach((p, j) => { const q = sc(st, W, H, p); if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); g.globalAlpha = 1; });
    const an = analisar(P, R);
    /* círculos de viragem (tracejados) */
    if (an && an.Xc != null && isFinite(an.Xc) && Math.abs(an.Xc) < 400) {
      const Cw = S([an.Xc, 0]);
      const rodas = P.moto ? [[0, 0], [0, P.L]] : [[-P.b / 2 - P.e, 0], [P.b / 2 + P.e, 0], centroRoda(P, -1, R.dL), centroRoda(P, 1, R.dR)];
      if (st.circ) { g.setLineDash([3 * dpr, 6 * dpr]); g.lineWidth = 1 * dpr; rodas.forEach((p, i) => { const rr = Math.hypot(p[0] - an.Xc, p[1]) * z; g.strokeStyle = i < 2 ? 'rgba(56,189,248,.55)' : 'rgba(244,114,182,.6)'; g.beginPath(); g.arc(Cw[0], Cw[1], rr, 0, TAU); g.stroke(); }); g.setLineDash([]); }
      /* eixos das rodas até o centro */
      if (st.linhas) {
        g.setLineDash([8 * dpr, 5 * dpr]); g.lineWidth = 1.4 * dpr; g.strokeStyle = '#ef4444';
        const ext = (lado, d) => { const C = P.moto ? [0, P.L] : centroRoda(P, lado, d), X = cruzaEixo(P, lado, d); if (X == null) return; const a = S(C), b = S([X, 0]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
        if (P.moto) ext(0, R.d); else { ext(-1, R.dL); ext(1, R.dR); }
        const a = S([Math.min(an.Xc, -P.b) - 0.5, 0]), b = S([Math.max(an.Xc, P.b) + 0.5, 0]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        g.setLineDash([]);
      }
      /* zona de discordância (Ackermann imperfeito) e centro */
      if (!P.moto && an.erro > 0.02) { const a = S([an.XL, 0]), b = S([an.XR, 0]); g.strokeStyle = '#fb923c'; g.lineWidth = 5 * dpr; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); [a, b].forEach((q) => { g.fillStyle = '#fb923c'; g.beginPath(); g.arc(q[0], q[1], 4 * dpr, 0, TAU); g.fill(); }); }
      { const a = S([0, 0]); g.strokeStyle = '#ef4444'; g.lineWidth = 4 * dpr; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(Cw[0], Cw[1]); g.stroke(); }   /* raio (barra vermelha, como no gif) */
      const rc = 9 * dpr; g.fillStyle = '#facc15'; g.strokeStyle = '#0b2545'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(Cw[0], Cw[1], rc, 0, TAU); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(Cw[0] - rc, Cw[1]); g.lineTo(Cw[0] + rc, Cw[1]); g.moveTo(Cw[0], Cw[1] - rc); g.lineTo(Cw[0], Cw[1] + rc); g.stroke();
      g.fillStyle = '#fde68a'; g.fillText(an.erro > 0.02 ? 'centros de viragem (um por roda: não coincidem)' : 'centro instantâneo de viragem', Cw[0] + 14 * dpr, Cw[1] - 14 * dpr);
    } else if (an && an.Xc != null && isFinite(an.Xc)) {
      const lado = an.Xc < 0 ? -1 : 1, q = S([0, 0]); g.fillStyle = '#facc15'; g.fillText((lado < 0 ? '◀ ' : '') + 'centro de viragem a ' + f1(Math.abs(an.Xc)) + ' m' + (lado > 0 ? ' ▶' : ''), lado < 0 ? 12 * dpr : W - 260 * dpr, q[1] - 8 * dpr);
    }
    /* prolongamento dos braços de direção (as "linhas de Ackermann") */
    if (st.linhas && !P.moto) {
      g.setLineDash([2 * dpr, 4 * dpr]); g.strokeStyle = 'rgba(253,186,116,.9)'; g.lineWidth = 1.2 * dpr;
      [-1, 1].forEach((l) => { const K = kp(P, l), T0 = ponta(P, l, 0), v = [T0[0] - K[0], T0[1] - K[1]], t = Math.abs(v[1]) > 1e-6 ? (-K[1]) / v[1] : 0; if (t <= 0) return; const a = S(K), b = S([K[0] + v[0] * t, K[1] + v[1] * t]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      g.setLineDash([]);
    }
    desenharVeiculo(g, st, S, z, dpr);
    /* cotas */
    if (st.cotas && !(st.pose.h || st.pose.x || st.pose.y)) {
      const s = sgnS(P); g.strokeStyle = '#bae6fd'; g.fillStyle = '#bae6fd'; g.lineWidth = 1 * dpr;
      const xL = -(P.b / 2 + P.e + P.tw + 0.35); const a = S([xL, 0]), b = S([xL, s * P.L]);
      cota(g, a, b, 'L = ' + f2(P.L) + ' m (entre-eixos)', dpr);
      if (!P.moto) { const yb = s * P.L + s * (P.r + 0.35); const c = S([-P.b / 2, yb]), d = S([P.b / 2, yb]); cota(g, c, d, 'b = ' + f2(P.b) + ' m (entre pinos-mestres)', dpr); }
    }
    /* alças */
    if (!P.moto && !(st.pose.h || st.pose.x || st.pose.y)) alcas(st, W, H).forEach((a) => { if (a.k === 'volante') return; const on = st.hover === a.k; g.fillStyle = on ? '#facc15' : '#f8fafc'; g.strokeStyle = '#0b2545'; g.lineWidth = 2 * dpr; const r = (on ? 7 : 5.5) * dpr; g.fillRect(a.p[0] - r, a.p[1] - r, 2 * r, 2 * r); g.strokeRect(a.p[0] - r, a.p[1] - r, 2 * r, 2 * r); if (on) { g.fillStyle = '#fde68a'; g.fillText({ eixo: 'entre-eixos', bitola: 'bitola', braco: 'braço de direção', centro: 'centro de viragem (arraste)' }[a.k], a.p[0] + 12 * dpr, a.p[1] - 8 * dpr); } });
    /* volante */
    const vg = volGeo(W, H); desenharVolante(g, vg, st.P.moto ? st.th * 3 : st.th, dpr, st.hover === 'volante');
    g.fillStyle = '#e0f2fe'; g.textAlign = 'center'; g.fillText((st.P.moto ? 'guidão ' : 'volante ') + Math.round(st.th * R2D) + '°', vg.x, vg.y + vg.R + 18 * dpr); g.textAlign = 'left';
    /* leitura */
    const L = [];
    L.push(P.nome);
    if (P.moto) { L.push('esterço δ = ' + f1(st.th * R2D) + '°'); if (an && an.Xc != null) L.push('raio (roda traseira) R = L / tan δ = ' + f2(Math.abs(an.Xc)) + ' m'); }
    else if (an && an.Xc != null && isFinite(an.Xc)) {
      L.push('roda interna δi = ' + f1(an.di * R2D) + '°   externa δe = ' + f1(an.dout * R2D) + '°');
      L.push('Ackermann ideal: cot δe − cot δi = b/L → δe = ' + f1(an.dIdeal * R2D) + '°');
      L.push('Ackermann = ' + Math.round(an.pct) + ' %   desencontro dos centros = ' + (an.erro < 0.005 ? '0' : f2(an.erro)) + ' m');
      L.push('raio no eixo ' + (P.tras ? 'dianteiro' : 'traseiro') + ' = ' + f2(an.raioEixo) + ' m   giro (meio-fio) ⌀ ' + f1(an.raioExt * 2) + ' m');
    } else L.push('rodas retas: centro de viragem no infinito (linha reta)');
    if (!P.moto) L.push('braço: ' + Math.round(P.a * 1000) + ' mm a ' + f1(P.beta * R2D) + '°' + (P.mec === 'ideal' ? '   ideal: ângulos pela fórmula (nenhum trapézio real faz isso em todos os ângulos)' : P.mec === 'cremalheira' ? '   cremalheira ' + (R && R.u ? (R.u > 0 ? '→ ' : '← ') + Math.round(Math.abs(R.u) * 1000) + ' mm' : '0 mm') : '   barra de direção (trapézio)'));
    g.fillStyle = 'rgba(10,24,48,.78)'; g.fillRect(8 * dpr, 8 * dpr, 470 * dpr, (L.length * 16 + 10) * dpr);
    g.fillStyle = '#e0f2fe'; L.forEach((t, i) => { g.fillStyle = i ? '#e0f2fe' : '#7dd3fc'; g.fillText(t, 16 * dpr, (24 + i * 16) * dpr); });
    if (st.destaque) { g.fillStyle = '#facc15'; g.fillText('▶ ' + st.destaque, 16 * dpr, (L.length * 16 + 34) * dpr); }
    /* [317ª] linha de leitura no pé (como no gif): raio e ângulos externo/interno */
    if (!P.moto && an && an.Xc != null && isFinite(an.Xc)) { const t = 'Raio: ' + Math.round(an.raioEixo * 1000) + ' mm  ·  Ângulo externo: ' + (an.dout * R2D).toFixed(2).replace('.', ',') + '°  ·  Ângulo interno: ' + (an.di * R2D).toFixed(2).replace('.', ',') + '°'; g.font = Math.round(14 * dpr) + 'px Georgia,serif'; const tw = g.measureText(t).width, cx = Math.min(W / 2, volGeo(W, H).x - volGeo(W, H).R - 20 * dpr - tw / 2); g.fillStyle = 'rgba(10,24,48,.8)'; g.fillRect(cx - tw / 2 - 10 * dpr, H - 30 * dpr, tw + 20 * dpr, 24 * dpr); g.fillStyle = '#e0f2fe'; g.textAlign = 'center'; g.fillText(t, cx, H - 13 * dpr); g.textAlign = 'left'; }
  }
  function cota(g, a, b, txt, dpr) {
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), seta = (p, s) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - s * Math.cos(ang - 0.4) * 8 * dpr, p[1] - s * Math.sin(ang - 0.4) * 8 * dpr); g.lineTo(p[0] - s * Math.cos(ang + 0.4) * 8 * dpr, p[1] - s * Math.sin(ang + 0.4) * 8 * dpr); g.closePath(); g.fill(); };
    seta(b, 1); seta(a, -1);
    g.save(); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); let r = ang; if (r > Math.PI / 2 || r < -Math.PI / 2) r += Math.PI; g.rotate(r); g.textAlign = 'center'; g.fillText(txt, 0, -6 * dpr); g.restore();
  }
  function roda2D(g, S, c, d, P, z, dpr, cor, ang0) {
    const q = S(c), L = P.r * 2 * z, Wt = P.tw * z; g.save(); g.translate(q[0], q[1]); g.rotate(-(d + (ang0 || 0)));
    g.fillStyle = 'rgba(14,40,74,.92)'; g.strokeStyle = cor; g.lineWidth = 1.6 * dpr; g.beginPath(); g.rect(-Wt / 2, -L / 2, Wt, L); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(186,230,253,.55)'; g.lineWidth = 1 * dpr; g.beginPath(); const n = 9; for (let i = 1; i < n; i++) { const y = -L / 2 + L * i / n; g.moveTo(-Wt / 2 + 2, y - Wt * 0.18); g.lineTo(0, y + Wt * 0.12); g.lineTo(Wt / 2 - 2, y - Wt * 0.18); } g.stroke();
    g.restore();
  }
  function junta(g, q, dpr, cor) { g.fillStyle = cor || '#facc15'; g.strokeStyle = '#0b2545'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(q[0], q[1], 4.5 * dpr, 0, TAU); g.fill(); g.stroke(); }
  function barra(g, a, b, larg, cor, dpr) { g.strokeStyle = cor; g.lineCap = 'round'; g.lineWidth = Math.max(2 * dpr, larg); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.lineCap = 'butt'; }
  function desenharVeiculo(g, st, S, z, dpr) {
    const P = st.P, R = st.R, s = sgnS(P), ln = '#e0f2fe';
    const dst = (k) => st.destaque && st.destaque.indexOf(k) >= 0;
    if (P.moto) {
      barra(g, S([0, 0]), S([0, P.L]), 0.12 * z, 'rgba(125,211,252,.35)', dpr);
      roda2D(g, S, [0, 0], 0, P, z, dpr, ln); roda2D(g, S, [0, P.L], R.d, P, z, dpr, '#f472b6');
      const gA = S(rot([-0.35, 0], R.d).map((v, i) => v + [0, P.L][i])), gB = S(rot([0.35, 0], R.d).map((v, i) => v + [0, P.L][i]));
      barra(g, gA, gB, 0.04 * z, '#facc15', dpr); junta(g, S([0, P.L]), dpr);
      return;
    }
    /* eixo fixo (com diferencial, como no desenho original — aqui em traço de prancha) */
    const yF = 0; barra(g, S([-P.b / 2 - P.e, yF]), S([P.b / 2 + P.e, yF]), 0.09 * z, 'rgba(125,211,252,.55)', dpr);
    if (!P.tras) { const q = S([0, 0]), w = 0.3 * z, h = 0.24 * z; g.save(); g.translate(q[0], q[1]); g.rotate(-st.pose.h); g.fillStyle = 'rgba(14,40,74,.95)'; g.strokeStyle = ln; g.lineWidth = 1.4 * dpr; g.beginPath(); g.moveTo(-w / 2, -h * 0.3); g.lineTo(-w / 3, -h / 2); g.lineTo(w / 3, -h / 2); g.lineTo(w / 2, -h * 0.3); g.lineTo(w / 2, h * 0.3); g.lineTo(w / 3, h / 2); g.lineTo(-w / 3, h / 2); g.lineTo(-w / 2, h * 0.3); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    roda2D(g, S, [-P.b / 2 - P.e, 0], st.pose.h, P, z, dpr, ln); roda2D(g, S, [P.b / 2 + P.e, 0], st.pose.h, P, z, dpr, ln);
    /* ajuste da rotação das rodas pela pose */
    const yk = s * P.L;
    /* travessa / eixo dianteiro */
    if (P.mec === 'barra') barra(g, S([-P.b / 2, yk]), S([P.b / 2, yk]), 0.08 * z, dst('eixo') ? '#facc15' : 'rgba(186,230,253,.75)', dpr);
    else barra(g, S([-P.b / 2 + 0.12, yk + s * 0.04]), S([P.b / 2 - 0.12, yk + s * 0.04]), 0.06 * z, 'rgba(125,211,252,.35)', dpr);
    /* rodas esterçadas */
    [[-1, R.dL], [1, R.dR]].forEach(([l, d]) => roda2D(g, S, centroRoda(P, l, d), d + st.pose.h, P, z, dpr, dst('roda') ? '#facc15' : '#f472b6'));
    /* mangas e braços */
    [[-1, R.dL], [1, R.dR]].forEach(([l, d]) => {
      const K = kp(P, l), Tp = ponta(P, l, d), C = centroRoda(P, l, d);
      barra(g, S(K), S(C), 0.05 * z, '#94a3b8', dpr);
      barra(g, S(K), S(Tp), 0.045 * z, dst('braço') ? '#facc15' : '#c2773a', dpr);
      junta(g, S(K), dpr, dst('pino') ? '#fef08a' : '#facc15');
    });
    const tL = ponta(P, -1, R.dL), tR = ponta(P, 1, R.dR);
    if (P.mec === 'barra') { barra(g, S(tL), S(tR), 0.03 * z, dst('barra') ? '#fde047' : '#eab308', dpr); }
    else {
      const jL = [-P.jr + R.u, R.yr], jR = [P.jr + R.u, R.yr];
      const cx0 = S([-P.jr + 0.04, R.yr]), cx1 = S([P.jr - 0.04, R.yr]); barra(g, cx0, cx1, (P.cil ? 0.09 : 0.06) * z, 'rgba(203,213,225,.85)', dpr);
      barra(g, S(jL), S(jR), 0.022 * z, dst('cremalheira') ? '#facc15' : '#64748b', dpr);
      if (!P.cil) { const pq = S([-P.jr * 0.55, R.yr]); g.save(); g.translate(pq[0], pq[1]); g.rotate(-st.th - st.pose.h); g.strokeStyle = dst('pinhão') ? '#facc15' : '#e0f2fe'; g.lineWidth = 1.4 * dpr; const rr = Math.max(5 * dpr, 0.035 * z); g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.lineTo(Math.cos(a) * rr * (i % 2 ? 0.8 : 1), Math.sin(a) * rr * (i % 2 ? 0.8 : 1)); } g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(rr, 0); g.stroke(); g.restore(); }
      barra(g, S(jL), S(tL), 0.025 * z, dst('barra') ? '#fde047' : '#eab308', dpr); barra(g, S(jR), S(tR), 0.025 * z, dst('barra') ? '#fde047' : '#eab308', dpr);
      junta(g, S(jL), dpr); junta(g, S(jR), dpr);
    }
    junta(g, S(tL), dpr, dst('terminal') ? '#fef08a' : '#facc15'); junta(g, S(tR), dpr, dst('terminal') ? '#fef08a' : '#facc15');
  }
  function desenharVolante(g, vg, th, dpr, on) {
    g.save(); g.translate(vg.x, vg.y);
    g.fillStyle = 'rgba(10,24,48,.7)'; g.beginPath(); g.arc(0, 0, vg.R + 10 * dpr, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(125,211,252,.35)'; g.lineWidth = 1 * dpr; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * (vg.R + 4 * dpr), Math.sin(a) * (vg.R + 4 * dpr)); g.lineTo(Math.cos(a) * (vg.R + 9 * dpr), Math.sin(a) * (vg.R + 9 * dpr)); g.stroke(); }
    g.rotate(-th);
    g.strokeStyle = on ? '#facc15' : '#e0f2fe'; g.lineWidth = Math.max(5 * dpr, vg.R * 0.16); g.beginPath(); g.arc(0, 0, vg.R * 0.86, 0, TAU); g.stroke();
    g.lineWidth = Math.max(4 * dpr, vg.R * 0.11); [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3].forEach((a) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * vg.R * 0.8, -Math.sin(a) * vg.R * 0.8); g.stroke(); });
    g.fillStyle = '#0369a1'; g.beginPath(); g.arc(0, 0, vg.R * 0.22, 0, TAU); g.fill();
    g.fillStyle = '#f43f5e'; g.fillRect(-3 * dpr, -vg.R * 0.86 - 6 * dpr, 6 * dpr, 12 * dpr);   /* marca do topo (ponto morto) */
    g.restore();
  }

  /* ════════════════ MOTO: inclinação ════════════════ */
  function desenharMoto(g, W, H, st, t) {
    const v = st.moto.v / 3.6, Rr = st.moto.R, phi = Math.atan(v * v / (9.81 * Rr)), dpr = W / Math.max(1, g.canvas.getBoundingClientRect().width || W);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b2545'; g.fillRect(0, 0, W, H);
    const fs = Math.round(13 * dpr); g.font = fs + 'px ui-monospace,Consolas,monospace';
    /* vista traseira à esquerda */
    const cx = W * 0.27, gy = H * 0.82, k = Math.min(W, H) * 0.32;
    g.strokeStyle = 'rgba(125,211,252,.4)'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(cx - k * 1.2, gy); g.lineTo(cx + k * 1.2, gy); g.stroke();
    g.save(); g.translate(cx, gy); g.rotate(-phi);
    g.fillStyle = '#12305a'; g.strokeStyle = '#e0f2fe'; g.lineWidth = 2 * dpr;
    g.beginPath(); g.ellipse(0, -k * 0.32, k * 0.07, k * 0.32, 0, 0, TAU); g.fill(); g.stroke();   /* pneu */
    g.fillStyle = '#0369a1'; g.fillRect(-k * 0.18, -k * 0.95, k * 0.36, k * 0.45); g.strokeRect(-k * 0.18, -k * 0.95, k * 0.36, k * 0.45);   /* moto */
    g.fillStyle = '#f472b6'; g.beginPath(); g.arc(0, -k * 1.32, k * 0.13, 0, TAU); g.fill(); g.fillRect(-k * 0.12, -k * 1.2, k * 0.24, k * 0.3);   /* piloto */
    /* centro de massa e forças */
    const cgY = -k * 0.85; g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, cgY, 6 * dpr, 0, TAU); g.fill();
    g.restore();
    const cg = [cx - Math.sin(phi) * k * 0.85, gy - Math.cos(phi) * k * 0.85], s = k * 0.55;
    const seta = (a, b, cor, txt) => { g.strokeStyle = cor; g.fillStyle = cor; g.lineWidth = 3 * dpr; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); const an = Math.atan2(b[1] - a[1], b[0] - a[0]); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] - Math.cos(an - 0.4) * 12 * dpr, b[1] - Math.sin(an - 0.4) * 12 * dpr); g.lineTo(b[0] - Math.cos(an + 0.4) * 12 * dpr, b[1] - Math.sin(an + 0.4) * 12 * dpr); g.closePath(); g.fill(); if (txt) g.fillText(txt, b[0] + 6 * dpr, b[1] + 4 * dpr); };
    const ac = Math.min(3, v * v / Rr / 9.81);
    seta(cg, [cg[0], cg[1] + s], '#38bdf8', 'peso m·g');
    seta(cg, [cg[0] - s * ac, cg[1]], '#f472b6', 'centrípeta m·v²/R');
    g.setLineDash([6 * dpr, 4 * dpr]); g.strokeStyle = '#facc15'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.moveTo(cx, gy); g.lineTo(cx - Math.sin(phi) * k * 1.6, gy - Math.cos(phi) * k * 1.6); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#facc15'; g.fillText('φ = ' + f1(phi * R2D) + '°', cx + 10 * dpr, gy - k * 1.45);
    /* vista de cima à direita: trajetória */
    const ox = W * 0.72, oy = H * 0.5, rr = Math.min(W * 0.22, H * 0.4);
    g.strokeStyle = 'rgba(244,114,182,.6)'; g.setLineDash([4 * dpr, 6 * dpr]); g.beginPath(); g.arc(ox, oy, rr, 0, TAU); g.stroke(); g.setLineDash([]);
    const a = (t * v / Rr) % TAU; g.fillStyle = '#e0f2fe'; g.beginPath(); g.arc(ox + Math.cos(a) * rr, oy - Math.sin(a) * rr, 7 * dpr, 0, TAU); g.fill();
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(ox, oy, 5 * dpr, 0, TAU); g.fill(); g.fillText('centro (R = ' + Rr + ' m)', ox + 8 * dpr, oy - 8 * dpr);
    const L = ['tan φ = v² / (g·R)   →   φ = atan(' + f1(v) + '² / (9,81 × ' + Rr + ')) = ' + f1(phi * R2D) + '°', 'aceleração lateral = ' + f2(v * v / Rr / 9.81) + ' g' + (phi > 50 * D2R ? '   ⚠ acima do limite de aderência de pneus de rua (~1 g, ~45–50°)' : ''), 'Guidão: esterço δ ≈ L / R = ' + f2(st.P.L / Rr * R2D) + '° (para L = ' + f2(st.P.L) + ' m) — quase nada; quem faz a curva é a inclinação.'];
    g.fillStyle = 'rgba(10,24,48,.78)'; g.fillRect(8 * dpr, 8 * dpr, Math.min(W - 16 * dpr, 760 * dpr), (L.length * 18 + 10) * dpr); g.fillStyle = '#e0f2fe'; L.forEach((tx, i) => g.fillText(tx, 16 * dpr, (26 + i * 18) * dpr));
  }

  /* ════════════════ FARÓIS: alto × baixo (vista lateral) ════════════════ */
  function desenharFarol(g, W, H, st) {
    const F = st.farol, dpr = W / Math.max(1, g.canvas.getBoundingClientRect().width || W);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#081a33'; g.fillRect(0, 0, W, H);
    const fs = Math.round(12 * dpr); g.font = fs + 'px ui-monospace,Consolas,monospace';
    const x0 = 70 * dpr, gy = H * 0.78, escX = (W - x0 - 30 * dpr) / 130, escY = H * 0.5 / 2.4;   /* eixo x: 0–130 m (comprimido), y: 0–2,4 m (exagerado) */
    const X = (m) => x0 + m * escX, Y = (m) => gy - m * escY;
    g.strokeStyle = 'rgba(125,211,252,.15)'; g.lineWidth = 1; for (let m = 0; m <= 130; m += 10) { g.beginPath(); g.moveTo(X(m), Y(0)); g.lineTo(X(m), Y(2.4)); g.stroke(); g.fillStyle = 'rgba(186,230,253,.6)'; g.fillText(m + ' m', X(m) - 10 * dpr, gy + 16 * dpr); }
    g.strokeStyle = '#38bdf8'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(X(-5), gy); g.lineTo(X(130), gy); g.stroke();
    const arfa = F.carga * 0.9;   /* carga atrás levanta a frente: ~0,9 % */
    const inclEf = F.incl - arfa, hF = F.h;
    /* carro (silhueta) */
    g.fillStyle = '#12305a'; g.strokeStyle = '#e0f2fe'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.moveTo(X(-4.2), Y(0.25)); g.lineTo(X(0), Y(0.3)); g.lineTo(X(0), Y(hF + 0.15)); g.lineTo(X(-1), Y(1.0)); g.lineTo(X(-2.2), Y(1.45)); g.lineTo(X(-3.8), Y(1.45)); g.lineTo(X(-4.2), Y(1.0)); g.closePath(); g.fill(); g.stroke();
    /* facho */
    const alcance = inclEf > 0.05 ? hF / (inclEf / 100) : 999;
    if (F.alto) {
      const gr = g.createLinearGradient(X(0), 0, X(130), 0); gr.addColorStop(0, 'rgba(254,249,195,.55)'); gr.addColorStop(1, 'rgba(254,249,195,.05)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(X(0), Y(hF)); g.lineTo(X(130), Y(hF + 130 * Math.tan(1.2 * D2R))); g.lineTo(X(130), Y(0)); g.lineTo(X(Math.min(130, hF / Math.tan(2.5 * D2R))), Y(0)); g.closePath(); g.fill();
      g.strokeStyle = '#fde047'; g.setLineDash([6 * dpr, 4 * dpr]); g.beginPath(); g.moveTo(X(0), Y(hF)); g.lineTo(X(130), Y(hF)); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#fde047'; g.fillText('farol ALTO: eixo do facho na horizontal — ilumina > 100 m e ofusca quem vem', X(12), Y(2.15));
    } else {
      const xc = Math.min(130, alcance);
      const gr = g.createLinearGradient(X(0), 0, X(xc), 0); gr.addColorStop(0, 'rgba(254,249,195,.55)'); gr.addColorStop(1, 'rgba(254,249,195,.12)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(X(0), Y(hF)); g.lineTo(X(xc), Y(Math.max(0, hF - xc * inclEf / 100))); g.lineTo(X(xc), Y(0)); g.lineTo(X(Math.min(xc, hF / Math.tan(8 * D2R))), Y(0)); g.closePath(); g.fill();
      g.strokeStyle = '#fde047'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(X(0), Y(hF)); g.lineTo(X(xc), Y(Math.max(0, hF - xc * inclEf / 100))); g.stroke();
      g.fillStyle = '#fde047'; g.fillText('farol BAIXO: linha de corte inclinada ' + f1(inclEf) + ' % para baixo → toca o chão a ' + (alcance > 900 ? '∞' : Math.round(alcance) + ' m'), X(12), Y(2.15));
    }
    /* motorista que vem em sentido contrário (olhos a 1,1 m) */
    const xo = 60; g.fillStyle = '#f472b6'; g.beginPath(); g.arc(X(xo), Y(1.1), 6 * dpr, 0, TAU); g.fill(); g.fillText('olhos de quem vem (1,1 m) a 60 m', X(xo) + 10 * dpr, Y(1.1) - 8 * dpr);
    const hNo = F.alto ? hF : hF - xo * inclEf / 100, ofusca = F.alto || hNo >= 1.1 - 0.05;
    g.fillStyle = ofusca ? '#f87171' : '#4ade80'; g.fillText(ofusca ? '⚠ ofusca' : '✓ não ofusca', X(xo) + 10 * dpr, Y(1.1) + 16 * dpr);
    const L = ['altura do farol ' + f2(hF) + ' m · inclinação inicial ' + f1(F.incl) + ' % (1 % = 1 cm por metro)' + (arfa ? ' − carga ' + f1(arfa) + ' % = ' + f1(inclEf) + ' %' : ''), 'regulador de altura (botão no painel) compensa a carga baixando o facho; faróis de LED/xenônio costumam ter nivelamento automático.', 'escala vertical exagerada ×' + Math.round(escY / escX) + ' para enxergar a inclinação.'];
    g.fillStyle = 'rgba(10,24,48,.8)'; g.fillRect(8 * dpr, 8 * dpr, Math.min(W - 16 * dpr, 860 * dpr), (L.length * 17 + 10) * dpr); g.fillStyle = '#e0f2fe'; L.forEach((tx, i) => g.fillText(tx, 16 * dpr, (24 + i * 17) * dpr));
  }

  /* ════════════════ TEXTOS ════════════════ */
  const TXT = {
    oque: '<h4>Por que as duas rodas não viram igual</h4><p>Numa curva, cada roda descreve um círculo em volta do <b>mesmo centro</b> — o <b>centro instantâneo de viragem</b>. Ele fica na reta que prolonga o <b>eixo fixo</b> (o traseiro, nos carros). A roda de <b>dentro</b> anda num círculo menor, então precisa virar <b>mais</b> que a de fora. Se as duas virassem o mesmo ângulo (braços paralelos), cada uma apontaria para um centro diferente e uma delas teria de <b>arrastar de lado</b>: pneu gasto, chiado e esforço no volante em manobras.</p><p>A <b>geometria de Ackermann</b> resolve isso só com a forma das peças: os <b>braços de direção</b> das mangas são inclinados para dentro de modo que, com as rodas retas, seus prolongamentos se encontram no <b>centro do eixo traseiro</b>. Ligados por uma barra (ou pela cremalheira), o quadrilátero formado — o "trapézio de direção" — faz a roda de dentro virar mais, quase na medida certa, em qualquer ângulo.</p><p><b>Experimente</b>: gire o volante; as linhas vermelhas (eixos das rodas) se encontram no ponto amarelo. Troque "Braços" para <b>paralelos</b> e veja os dois centros se separarem (traço laranja). Arraste as alças ◻ (entre-eixos, bitola, braço) e a planta inteira.</p>',
    conta: '<h4>A conta</h4><p>Com <b>L</b> = entre-eixos e <b>b</b> = distância entre os pinos-mestres, o centro está a uma distância <b>R</b> do centro do eixo traseiro. Cada roda dianteira aponta perpendicularmente à reta que a liga ao centro:</p><p><code>tan δi = L / (R − b/2)</code> &nbsp; <code>tan δe = L / (R + b/2)</code></p><p>Subtraindo as cotangentes, R desaparece — a <b>condição de Ackermann</b>:</p><p style="font-size:15px"><code>cot δe − cot δi = b / L</code></p><p>Exemplo (carro, L = 2,60 m, b = 1,48 m): roda interna a 35° → cot 35° = 1,428; + 0,569 = 1,997 → δe = 26,6°. Diferença de 8,4°.</p><p><b>Porcentagem de Ackermann</b> = (δi − δe) / (δi − δe ideal) × 100. 100 % = ideal; 0 % = paralelo; negativo = anti-Ackermann. O trapézio real chega perto de 100 % só numa faixa de ângulos (o painel mostra o valor ao vivo).</p><p><b>Raio de giro</b> (diâmetro de meio-fio a meio-fio) é medido pela roda dianteira externa: carros pequenos ~10 m, ônibus urbanos ~21–24 m.</p>',
    pratica: '<h4>Na prática</h4><ul><li><b>Baixa velocidade</b> (manobras, estacionamento): Ackermann é o ideal — os pneus quase não escorregam.</li><li><b>Alta velocidade</b>: os pneus trabalham com <b>ângulo de deriva</b> (escorregamento lateral elástico, alguns graus); a roda de fora, mais carregada, precisa de mais deriva. Por isso carros de rua usam Ackermann parcial (~50–80 %) e carros de corrida às vezes usam <b>paralelo ou anti-Ackermann</b> (pneus mais frios e mais aderência na curva rápida, pior nas manobras).</li><li>A geometria também muda com a suspensão trabalhando (convergência variável, "bump steer"): o terminal da barra precisa ficar alinhado aos braços da suspensão.</li><li><b>Empilhadeiras</b> viram as rodas <b>traseiras</b> (giram quase no próprio comprimento); o centro fica na linha do eixo dianteiro. Muitas usam um cilindro hidráulico de dupla haste no lugar da cremalheira, e viram ~50–80° na roda interna (aqui, com o cilindro simples, até ~55°; as de três rodas giram a roda traseira até 90°).</li><li><b>Motocicleta</b>: uma só roda dianteira — não há Ackermann; R ≈ L / tan δ, e quem faz a curva é a <b>inclinação</b> (aba 🏍️).</li></ul>',
    pecas: '<h4>As peças (veja no 🔧 Mecanismo 3D)</h4><ol><li><b>Volante</b> e <b>coluna de direção</b>, com <b>juntas cardã</b> (universais) para dobrar o eixo.</li><li><b>Pinhão e cremalheira</b>: o pinhão (engrenagem pequena) gira com o volante e empurra a cremalheira (barra dentada) para os lados. Relação típica: ~15:1 nos carros (3 voltas de batente a batente). Nos caminhões e ônibus, <b>caixa de direção</b> (rosca sem-fim e setor, com assistência hidráulica), <b>braço Pitman</b> e <b>barra de ligação</b>.</li><li><b>Coifas</b> (sanfonas de borracha) protegem a cremalheira.</li><li><b>Barras axiais</b> e <b>terminais de direção</b> (pivôs esféricos — articulações que giram em todas as direções).</li><li><b>Braço de direção</b> (parte da manga) — sua inclinação é que faz a geometria de Ackermann.</li><li><b>Manga de eixo</b>, que gira em torno do <b>eixo do pino-mestre</b> (nos carros, a linha entre o pivô inferior da bandeja e o topo do amortecedor), inclinado para dentro (<b>KPI</b>, ~10–15°) e para trás (<b>cáster</b>, ~3–7°): a roda volta sozinha ao centro.</li><li><b>Cubo</b>, rolamento, <b>disco</b> e <b>pinça</b> de freio, roda e pneu.</li></ol>',
    hist: '<h4>História</h4><ul><li><b>1758</b> — Erasmus Darwin (avô de Charles Darwin) concebe a ideia para carruagens, depois de um acidente com uma carruagem que tombou.</li><li><b>1816</b> — o carroceiro <b>Georg Lankensperger</b>, de Munique, cria a ligação de direção com as rodas virando ângulos diferentes.</li><li><b>1818</b> — <b>Rudolph Ackermann</b>, seu agente e editor em Londres, patenteia a solução para carruagens; o nome dele fica.</li><li><b>1878</b> — Charles Jeantaud (França) aperfeiçoa o trapézio para os primeiros automóveis; Amédée Bollée também a usou nos seus veículos a vapor.</li><li>Antes disso, carroças viravam o eixo dianteiro inteiro num pino central (como uma prancha giratória): instável e ocupando espaço.</li></ul><p>Imagem de referência: a ilustração da Wikipédia com o eixo, a barra amarela e o "Centre of turning circle" — aqui refeita como prancha técnica interativa.</p>',
    app: '<h4>No app</h4><p>Nos veículos dirigíveis do Ver em 3D, cada roda dianteira (traseira, na empilhadeira) é girada pela fórmula de Ackermann a partir do ângulo de esterço, os pneus giram pela distância percorrida (sem patinar) e cada roda tem amortecedor independente. A moto inclina φ = atan(v·ω/g). Os faróis têm 4 modos (alto, baixo, automático, desligado) — veja a aba 💡.</p>',
    moto: '<h4>Por que a moto inclina</h4><p>Na curva, o chão empurra o pneu para dentro (força centrípeta <code>m·v²/R</code>). Se a moto ficasse em pé, essa força, aplicada embaixo, a derrubaria para fora. Inclinando o ângulo <b>φ</b>, o peso passa a "puxar" para dentro na medida exata: <code>tan φ = v² / (g·R)</code>. Não depende da massa. Ex.: 60 km/h num raio de 50 m → φ ≈ 29,5°.</p><p>Para começar a curva, o piloto empurra o guidão <b>para o lado oposto</b> por um instante (<b>contraesterço</b>): a roda sai de baixo do centro de massa e a moto cai para dentro da curva. Depois, o esterço é pequeno (δ ≈ L/R).</p>',
    farol: '<h4>Farol alto × baixo</h4><p>O <b>farol baixo</b> tem uma <b>linha de corte</b> nítida: abaixo dela, luz; acima, quase nada — para não ofuscar quem vem. A linha é inclinada para baixo ~1 % (1 cm por metro) a partir da altura do farol e é <b>assimétrica</b>: do lado do acostamento ela sobe (~15° nos halógenos), iluminando placas e pedestres. A ~65 cm de altura e 1 %, o facho toca o chão a ~65 m.</p><p>O <b>farol alto</b> é um facho concentrado com o eixo na <b>horizontal</b>: ilumina bem mais de 100 m, mas ofusca. Use só sem ninguém à frente.</p><p>Carga no porta-malas levanta a frente e sobe o facho — por isso o <b>regulador de altura</b> (ou o nivelamento automático).</p>',
  };
  const ROTEIRO = [
    { t: 'Este é o eixo dianteiro visto de cima, como numa prancha técnica. Em amarelo, as articulações; em laranja-claro, os braços de direção.', parte: 'braço', acao: (st) => { st.vistaFn('2d'); st.setVol(0); } },
    { t: 'Repare: os prolongamentos dos braços (tracejado laranja) se encontram no centro do eixo traseiro. Isso é a geometria de Ackermann.', parte: 'braço' },
    { t: 'Girando o volante, a cremalheira empurra as barras e as mangas giram em torno dos pinos-mestres. A roda de dentro vira mais.', parte: 'cremalheira', acao: (st) => { st.setVol(200); } },
    { t: 'As linhas vermelhas são os eixos das rodas. Elas se cruzam num só ponto amarelo: o centro instantâneo de viragem, na linha do eixo traseiro.', parte: 'roda', acao: (st) => { st.setVol(320); } },
    { t: 'Agora com braços paralelos: cada roda aponta para um centro diferente (traço laranja). Uma delas teria de arrastar.', acao: (st) => { st.geo = 'paralelo'; J.el.querySelector('[data-a="geo"]').value = 'paralelo'; J.el.querySelector('[data-a="geo"]').onchange({ target: { value: 'paralelo' } }); } },
    { t: 'De volta ao Ackermann. Se o carro andar, cada pneu desenha um círculo em volta do mesmo centro.', acao: (st) => { J.el.querySelector('[data-a="geo"]').onchange({ target: { value: 'ideal' } }); J.el.querySelector('[data-a="geo"]').value = 'ideal'; if (!st.andar) J.el.querySelector('[data-a="andar"]').click(); } },
    { t: 'No mecanismo em 3D: volante, coluna com juntas cardã, pinhão e cremalheira, terminais esféricos, braço e manga com o eixo do pino-mestre inclinado.', acao: (st) => { if (st.andar) J.el.querySelector('[data-a="andar"]').click(); st.vistaFn('3d'); st.setVol(180); } },
    { t: 'De perto: o pinhão gira e a cremalheira anda para o lado. Cada volta do volante move a cremalheira alguns centímetros.', acao: () => { if (J.m3) J.m3.focar('pinhao'); } },
    { t: 'O terminal de direção é um pivô esférico: ele deixa a barra empurrar o braço mesmo com a suspensão subindo e descendo.', acao: () => { if (J.m3) J.m3.focar('terminalE'); } },
    { t: 'A manga gira em torno do eixo do pino-mestre, inclinado para dentro e para trás: é isso que faz o volante voltar sozinho ao centro.', acao: () => { if (J.m3) J.m3.focar('mangaE'); } },
  ];

  /* ════════════════ MECANISMO 3D ════════════════ */
  async function abrir3D(Jx, box) {
    if (Jx.m3) { Jx.m3.ativo = true; return; }
    const T = window.THREE || (typeof Engine3D !== 'undefined' && Engine3D._loadThree ? await Engine3D._loadThree() : null);
    if (!T) throw new Error('motor 3D não carregado');
    if (!J || J !== Jx) return;
    Jx.m3 = criar3D(T, Jx, box);
  }
  function criar3D(T, Jx, box) {
    const st = Jx.st, ren = new T.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    if (T.SRGBColorSpace) ren.outputColorSpace = T.SRGBColorSpace;
    ren.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; box.insertBefore(ren.domElement, box.firstChild);
    const cena = new T.Scene(); cena.background = new T.Color(0x0b2545);
    cena.add(new T.HemisphereLight(0xdbeafe, 0x0b2545, 1.1)); const sol = new T.DirectionalLight(0xffffff, 1.6); sol.position.set(3, 6, 4); cena.add(sol); const sol2 = new T.DirectionalLight(0x93c5fd, 0.6); sol2.position.set(-4, 3, -3); cena.add(sol2);
    const cam = new T.PerspectiveCamera(40, 1, 0.01, 200);
    const orb = { alvo: new T.Vector3(0, 0.3, -1.3), yaw: 0.75, pitch: 0.55, d: 4.6, alvoTo: null, dTo: null };
    const raiz = new T.Group(); cena.add(raiz);
    const grade = new T.GridHelper(40, 80, 0x2d5f94, 0x173a66); grade.position.y = 0.001; cena.add(grade);
    const M = {
      aco: new T.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.75, roughness: 0.35 }), escuro: new T.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.45 }),
      alu: new T.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.3, transparent: true, opacity: 0.38, depthWrite: false }),
      braco: new T.MeshStandardMaterial({ color: 0xa0522d, metalness: 0.4, roughness: 0.5 }), barra: new T.MeshStandardMaterial({ color: 0xeab308, metalness: 0.5, roughness: 0.35 }),
      junta: new T.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x6b4f00, metalness: 0.3, roughness: 0.4 }), borracha: new T.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }), sulco: new T.MeshStandardMaterial({ color: 0x111827, roughness: 0.9, transparent: true, opacity: 1 }),
      pneu: new T.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.92, transparent: true, opacity: 1 }), aro: new T.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.25, transparent: true, opacity: 1 }),
      disco: new T.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.85, roughness: 0.3 }), pinca: new T.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.45 }),
      chassi: new T.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.2, roughness: 0.6, transparent: true, opacity: 0.25, depthWrite: false }),
      mola: new T.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.4, roughness: 0.4 }), volante: new T.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
      linha: new T.LineDashedMaterial({ color: 0xef4444, dashSize: 0.12, gapSize: 0.07 }), linhaB: new T.LineDashedMaterial({ color: 0xfdba74, dashSize: 0.06, gapSize: 0.05 }), circ: new T.LineDashedMaterial({ color: 0xf472b6, dashSize: 0.1, gapSize: 0.1, transparent: true, opacity: 0.7 }),
      centro: new T.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x8a6d00 }),
    };
    const pecas = {};   /* chave → { obj, nome, desc } */
    const rotulos = [];
    let partes = null;
    const W3 = (x, y, h) => new T.Vector3(x, h, -y);   /* planta (x, y) + altura → three */
    const cil = (r, comp, mat, seg) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, comp, seg || 16), mat); return m; };
    /** malha cilíndrica ligando a → b (Vector3) */
    const ligar = (m, a, b) => { const d = new T.Vector3().subVectors(b, a), L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); m.scale.set(1, Math.max(1e-4, L), 1); };
    const haste = (r, mat) => cil(r, 1, mat, 12);
    const reg = (k, obj, nome, desc) => { pecas[k] = { obj, nome, desc }; obj.traverse((x) => { if (x.isMesh) x.userData.peca317 = k; }); };
    function roda(P, sterz) {
      const g = new T.Group(), r = P.r, w = P.tw;
      const pts = []; const ri = r * 0.62; pts.push(new T.Vector2(ri, -w / 2)); pts.push(new T.Vector2(r * 0.93, -w / 2)); pts.push(new T.Vector2(r, -w * 0.36)); pts.push(new T.Vector2(r, w * 0.36)); pts.push(new T.Vector2(r * 0.93, w / 2)); pts.push(new T.Vector2(ri, w / 2));
      const pneu = new T.Mesh(new T.LatheGeometry(pts, 40), M.pneu); pneu.rotation.z = Math.PI / 2; g.add(pneu);
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, sulco = new T.Mesh(new T.BoxGeometry(w * 0.7, 0.012, r * 0.08), M.sulco); sulco.position.set(0, Math.cos(a) * r * 1.002, Math.sin(a) * r * 1.002); sulco.rotation.x = -a; g.add(sulco); }
      const aro = new T.Mesh(new T.CylinderGeometry(ri, ri, w * 0.8, 32, 1, true), M.aro); aro.rotation.z = Math.PI / 2; g.add(aro);
      const raios = 5; for (let i = 0; i < raios; i++) { const a = i / raios * TAU, rr = new T.Mesh(new T.BoxGeometry(0.02, ri * 0.92, 0.04), M.aro); rr.position.set(sterz * w * 0.28, Math.cos(a) * ri * 0.46, Math.sin(a) * ri * 0.46); rr.rotation.x = -a; g.add(rr); }
      return g;
    }
    function construir() {
      if (partes) { raiz.remove(partes.g); partes.g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }
      Object.keys(pecas).forEach((k) => delete pecas[k]); rotulos.forEach((r) => r.el.remove()); rotulos.length = 0;
      const P = st.P, g = new T.Group(); raiz.add(g); partes = { g, P };
      const s = sgnS(P), yk = s * P.L, h0 = P.r;
      const linhaC = (mat) => { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)); const l = new T.Line(geo, mat); l.frustumCulled = false; g.add(l); return l; };
      if (P.moto) {
        /* moto: garfo com cáster e trail (vista simplificada) */
        const rT = roda(P, 1); rT.position.copy(W3(0, 0, h0)); rT.rotation.y = Math.PI / 2; g.add(rT);
        const garfo = new T.Group(); garfo.position.copy(W3(0, P.L, h0)); g.add(garfo);
        const inc = 25 * D2R; const eixo = new T.Group(); eixo.rotation.x = -inc; garfo.add(eixo);
        const rD = roda(P, 1); rD.rotation.y = Math.PI / 2; garfo.add(rD);
        const bain = haste(0.025, M.aco); ligar(bain, new T.Vector3(-0.09, 0, 0), new T.Vector3(-0.09 , 0.7 * Math.cos(inc), 0.7 * Math.sin(inc))); garfo.add(bain); const bain2 = bain.clone(); bain2.position.x = 0.09; garfo.add(bain2);
        const guidao = haste(0.014, M.escuro); ligar(guidao, new T.Vector3(-0.38, 0.75 * Math.cos(inc), 0.75 * Math.sin(inc)), new T.Vector3(0.38, 0.75 * Math.cos(inc), 0.75 * Math.sin(inc))); garfo.add(guidao);
        const quadro = haste(0.03, M.chassi); ligar(quadro, W3(0, 0, h0), W3(0, P.L - 0.2, h0 + 0.55)); g.add(quadro);
        reg('garfo', garfo, 'Garfo, roda dianteira e guidão', 'Na moto não existe Ackermann: uma só roda dianteira. O eixo de direção é inclinado ~25° (cáster) e a roda fica à frente da linha do eixo (trail): a moto se endireita sozinha.');
        partes.garfo = garfo; partes.rodas = [rT];
        partes.lin = [linhaC(M.linha), linhaC(M.linha)]; partes.circ = [];
        const ctr = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.02, 24), M.centro); g.add(ctr); partes.ctr = ctr; reg('centro', ctr, 'Centro de viragem', 'R = L / tan δ (modelo da bicicleta).');
        for (let i = 0; i < 2; i++) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(97 * 3), 3)); const l = new T.Line(geo, M.circ); l.frustumCulled = false; g.add(l); partes.circ.push(l); }
        orb.alvo.set(0, 0.5, -P.L / 2); orb.d = 3.4;
        return;
      }
      /* chassi (longarinas translúcidas) */
      const xl = Math.max(0.3, P.b / 2 - 0.32);
      partes.trilhos = [-1, 1].map((l) => { const lg = new T.Mesh(new T.BoxGeometry(0.06, 0.09, P.L + 1.2), M.chassi); lg.position.copy(W3(l * xl, s * P.L / 2, h0 + 0.16)); lg.visible = !raioX; g.add(lg); return lg; });
      /* eixo fixo + diferencial + rodas */
      const eixoF = haste(0.04, M.escuro); ligar(eixoF, W3(-P.b / 2 - P.e, 0, h0), W3(P.b / 2 + P.e, 0, h0)); g.add(eixoF);
      if (!P.tras) { const dif = new T.Mesh(new T.SphereGeometry(0.13, 20, 14), M.escuro); dif.scale.set(1, 0.85, 1.1); dif.position.copy(W3(0, 0, h0)); g.add(dif); }
      reg('eixoFixo', eixoF, P.tras ? 'Eixo dianteiro (fixo, de tração)' : 'Eixo traseiro (fixo)', 'O centro de viragem fica sempre sobre a reta deste eixo: as rodas dele não esterçam.');
      const rodasF = [-1, 1].map((l) => { const r = roda(P, l); r.position.copy(W3(l * (P.b / 2 + P.e + P.tw * 0.0), 0, h0)); g.add(r); return r; });
      /* ── lado esterçado: mangas que giram em torno do eixo do pino-mestre ── */
      const KPI = (P.mec === 'barra' ? 8 : 12) * D2R, CAS = (P.mec === 'barra' ? 3 : 5) * D2R;
      const yrArm = h0 - 0.02;   /* altura dos braços / cremalheira */
      const mangas = [-1, 1].map((l) => {
        const K = kp(P, l), base = W3(K[0], K[1], h0 - 0.16);
        const ax = new T.Vector3(-l * Math.tan(KPI), 1, s * Math.tan(CAS)).normalize();   /* topo inclinado para dentro e para trás */
        const piv = new T.Group(); piv.position.copy(base); g.add(piv);
        const q0 = new T.Group(); piv.add(q0);   /* q0: gira em torno de ax */
        const loc = (p) => p.clone().sub(base);
        /* [317ª] "detalhes da mecânica na roda por dentro" (foto enviada): manga fundida com olhais dos pivôs, ponta de eixo, cubo com
           prisioneiros e porcas, disco ventilado e furado, pinça com sangrador e flexível, braço de direção aparafusado, terminal tipo
           rótula (olhal + esfera) com coifa, pivôs com coifas; suspensão McPherson ou bandeja dupla (como na foto, com mola helicoidal) */
        const duplo = P.susp === 'duplo' && P.mec !== 'barra';
        const hTopo = P.mec === 'barra' ? 0.36 : duplo ? 0.4 : 0.62;
        const cRoda = W3(K[0] + l * P.e, K[1], h0), hubC = loc(cRoda).add(new T.Vector3(-l * 0.075, 0, 0));
        const topLoc = ax.clone().multiplyScalar(duplo || P.mec === 'barra' ? hTopo : 0.24);
        const prisma = (r0, r1, a, b, mat) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r0, 1, 6), mat); ligar(m, a, b); return m; };
        const corpo = new T.Group(); q0.add(corpo);
        corpo.add(prisma(0.034, 0.05, new T.Vector3(0, 0, 0), hubC, M.aco));               /* perna inferior da manga */
        corpo.add(prisma(0.05, 0.03, hubC, topLoc, M.aco));                                /* perna superior */
        const bossH = new T.Mesh(new T.CylinderGeometry(0.062, 0.062, 0.07, 24), M.aco); bossH.rotation.z = Math.PI / 2; bossH.position.copy(hubC); corpo.add(bossH);
        [new T.Vector3(0, 0, 0), topLoc].forEach((pp) => { const ol = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.05, 16), M.aco); ol.position.copy(pp); corpo.add(ol); });
        const orelha = (dy) => { const o2 = prisma(0.022, 0.018, hubC, hubC.clone().add(new T.Vector3(0, dy, s * P.r * 0.42)), M.aco); corpo.add(o2); };
        orelha(0.11); orelha(-0.07);   /* orelhas da pinça */
        if (!duplo && P.mec !== 'barra') { const abr = new T.Mesh(new T.CylinderGeometry(0.044, 0.044, 0.1, 16, 1, true), M.aco); abr.position.copy(ax.clone().multiplyScalar(0.25)); abr.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax); corpo.add(abr); }   /* braçadeira do amortecedor */
        const pino = haste(0.026, M.aco); ligar(pino, hubC, loc(cRoda).add(new T.Vector3(l * 0.03, 0, 0))); q0.add(pino);   /* ponta de eixo */
        const cubo = new T.Group(); cubo.position.copy(loc(cRoda)); q0.add(cubo);
        const flange = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.018, 28), M.aco); flange.rotation.z = Math.PI / 2; cubo.add(flange);
        const tampa = new T.Mesh(new T.CylinderGeometry(0.028, 0.032, 0.04, 16), M.aco); tampa.rotation.z = Math.PI / 2; tampa.position.x = l * 0.03; cubo.add(tampa);
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, por = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 0.03, 6), M.escuro); por.rotation.z = Math.PI / 2; por.position.set(l * 0.02, Math.cos(a) * 0.05, Math.sin(a) * 0.05); cubo.add(por); }
        const rDisco = P.r * 0.55, disco = new T.Group(); disco.position.copy(loc(cRoda)).add(new T.Vector3(-l * 0.035, 0, 0)); q0.add(disco);
        [-1, 1].forEach((f) => { const pl = new T.Mesh(new T.RingGeometry(rDisco * 0.42, rDisco, 40), M.disco); pl.rotation.y = Math.PI / 2; pl.position.x = f * 0.012; pl.material.side = T.DoubleSide; disco.add(pl); });
        const ventos = new T.Mesh(new T.CylinderGeometry(rDisco * 0.98, rDisco * 0.98, 0.024, 40, 1, true), M.escuro); ventos.rotation.z = Math.PI / 2; disco.add(ventos);
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, rr = rDisco * (0.62 + 0.24 * (i % 2)), fu = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.027, 6), M.borracha); fu.rotation.z = Math.PI / 2; fu.position.set(0, Math.cos(a) * rr, Math.sin(a) * rr); disco.add(fu); }
        const pinca = new T.Group(); pinca.position.copy(loc(cRoda)).add(new T.Vector3(-l * 0.035, 0.02, s * rDisco * 0.82)); q0.add(pinca);
        [-1, 1].forEach((f) => { const mt = new T.Mesh(new T.BoxGeometry(0.03, 0.17, 0.07), M.pinca); mt.position.x = f * 0.03; pinca.add(mt); });
        const ponte = new T.Mesh(new T.BoxGeometry(0.09, 0.05, 0.04), M.pinca); ponte.position.z = s * 0.03; pinca.add(ponte);
        const sangr = haste(0.004, M.aco); sangr.scale.y = 0.03; sangr.position.set(-l * 0.05, 0.08, 0); pinca.add(sangr);
        { const a = pinca.position.clone().add(new T.Vector3(-l * 0.06, 0.06, 0)), b = topLoc.clone().add(new T.Vector3(-l * 0.12, 0.05, s * 0.05)), m2 = a.clone().lerp(b, 0.5).add(new T.Vector3(-l * 0.07, 0.04, s * 0.05)); const fl = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m2, b), 20, 0.006, 6, false), M.borracha); q0.add(fl); }   /* flexível de freio */
        const rd = roda(P, l); rd.position.copy(loc(cRoda)); q0.add(rd);
        /* braço de direção aparafusado na manga, até o terminal (altura da cremalheira/barra) */
        const tip0 = ponta(P, l, 0), tipW = W3(tip0[0], tip0[1], yrArm), raizL = hubC.clone().add(new T.Vector3(0, yrArm - h0, 0));
        const braco = new T.Group(); q0.add(braco);
        braco.add(prisma(0.03, 0.017, raizL, loc(tipW), M.braco));
        [0.25, 0.45].forEach((t) => { const pf = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.05, 6), M.escuro); pf.position.copy(raizL.clone().lerp(loc(tipW), t)); braco.add(pf); });   /* parafusos */
        const pontaObj = new T.Object3D(); pontaObj.position.copy(loc(tipW)); q0.add(pontaObj);
        /* terminal: olhal (rótula) + esfera + coifa + pino */
        const term = new T.Group(); term.position.copy(loc(tipW)); q0.add(term);
        const esf = new T.Mesh(new T.SphereGeometry(0.02, 16, 12), M.junta); term.add(esf);
        const olhal = new T.Mesh(new T.TorusGeometry(0.024, 0.008, 8, 20), M.aco); olhal.rotation.x = Math.PI / 2; term.add(olhal);
        const coifaT = new T.Mesh(new T.CylinderGeometry(0.012, 0.024, 0.025, 14), M.borracha); coifaT.position.y = -0.024; term.add(coifaT);
        const porca = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.012, 6), M.escuro); porca.position.y = 0.022; term.add(porca);
        /* pivôs (inferior e superior/topo) com coifas */
        const pivInf = new T.Group(); piv.add(pivInf); pivInf.add(new T.Mesh(new T.SphereGeometry(0.026, 16, 12), M.junta)); const cfI = new T.Mesh(new T.CylinderGeometry(0.018, 0.034, 0.03, 14), M.borracha); cfI.position.y = 0.03; pivInf.add(cfI);
        const topo = base.clone().add(ax.clone().multiplyScalar(hTopo));
        let amort = null;
        const bx = l * Math.max(0.2, P.b / 2 - 0.38);
        const bandeja = (y, a2, mat) => { const b1 = W3(bx, K[1] + 0.18, y), b2 = W3(bx, K[1] - 0.2, y); [b1, b2].forEach((b) => { g.add(prisma(0.016, 0.016, b, a2, mat)); const bu = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.05, 14), M.borracha); bu.rotation.x = Math.PI / 2; bu.position.copy(b); g.add(bu); }); };
        if (P.mec !== 'barra') {
          amort = new T.Group(); g.add(amort);
          bandeja(h0 - 0.14, base, M.escuro);
          if (duplo) {
            bandeja(h0 + 0.2, topo, M.aco);   /* bandeja superior até o pivô superior */
            const pS = new T.Group(); pS.position.copy(topo); g.add(pS); pS.add(new T.Mesh(new T.SphereGeometry(0.024, 14, 10), M.junta)); const cfS = new T.Mesh(new T.CylinderGeometry(0.03, 0.016, 0.026, 14), M.borracha); cfS.position.y = -0.028; pS.add(cfS);
            reg('pivoS' + (l < 0 ? 'E' : 'D'), pS, 'Pivô superior (' + (l < 0 ? 'esquerda' : 'direita') + ')', 'Na bandeja dupla o eixo do pino-mestre é a reta entre o pivô inferior e o superior.');
            /* mola helicoidal + amortecedor da bandeja inferior até o chassi (como na foto) */
            const pB = base.clone().lerp(W3(bx, K[1], h0 - 0.14), 0.35).add(new T.Vector3(0, 0.02, 0)), pT = W3(bx * 0.82, K[1] + s * 0.05, h0 + 0.5);
            amort.add(prisma(0.026, 0.026, pB, pB.clone().lerp(pT, 0.55), M.aco)); amort.add(prisma(0.011, 0.011, pB.clone().lerp(pT, 0.5), pT, M.aco));
            const U = new T.Vector3().subVectors(pT, pB).normalize(), V1 = new T.Vector3(1, 0, 0).cross(U).normalize(), V2 = U.clone().cross(V1), c0 = pB.clone().addScaledVector(U, 0.08), Lm = pB.distanceTo(pT) - 0.14;
            const curva = new T.Curve(); curva.getPoint = (t) => { const a = t * TAU * 7; return c0.clone().addScaledVector(U, t * Lm).addScaledVector(V1, Math.cos(a) * 0.055).addScaledVector(V2, Math.sin(a) * 0.055); };
            amort.add(new T.Mesh(new T.TubeGeometry(curva, 200, 0.008, 6, false), M.mola));
          } else {
            const tubo = haste(0.032, M.aco); ligar(tubo, base.clone().add(ax.clone().multiplyScalar(0.2)), base.clone().add(ax.clone().multiplyScalar(0.45))); amort.add(tubo);
            const hasteA = haste(0.012, M.aco); ligar(hasteA, base.clone().add(ax.clone().multiplyScalar(0.45)), topo); amort.add(hasteA);
            const curva = new T.Curve(); const c0 = base.clone().add(ax.clone().multiplyScalar(0.42)), U = ax.clone(), V1 = new T.Vector3(1, 0, 0).cross(U).normalize(), V2 = U.clone().cross(V1);
            curva.getPoint = (t) => { const a = t * TAU * 6; return c0.clone().addScaledVector(U, t * 0.18).addScaledVector(V1, Math.cos(a) * 0.075).addScaledVector(V2, Math.sin(a) * 0.075); };
            amort.add(new T.Mesh(new T.TubeGeometry(curva, 160, 0.008, 6, false), M.mola));
            const prato = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.012, 24), M.aco); prato.position.copy(topo); prato.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax); amort.add(prato);
          }
        }
        const topoM = new T.Mesh(new T.SphereGeometry(0.022, 12, 10), M.junta); topoM.position.copy(topo); g.add(topoM);
        const eixoPM = linhaC(M.linhaB); const pa = eixoPM.geometry.attributes.position; const e0 = base.clone().addScaledVector(ax, -0.35), e1 = base.clone().addScaledVector(ax, 0.9); pa.setXYZ(0, e0.x, e0.y, e0.z); pa.setXYZ(1, e1.x, e1.y, e1.z); pa.needsUpdate = true; eixoPM.computeLineDistances();
        const nm = l < 0 ? 'E' : 'D', lad = l < 0 ? 'esquerda' : 'direita';
        reg('manga' + nm, corpo, 'Manga de eixo (' + lad + ')', 'Peça fundida que gira em torno do eixo do pino-mestre (tracejado laranja): ' + Math.round(KPI * R2D) + '° para dentro (KPI) e ' + Math.round(CAS * R2D) + '° para trás (cáster). Leva a ponta de eixo e o rolamento do cubo, as orelhas da pinça e o braço de direção aparafusado.');
        reg('braco' + nm, braco, 'Braço de direção (' + lad + ')', 'Aparafusado na manga e inclinado para dentro: com as rodas retas, seu prolongamento passa pelo centro do eixo ' + (P.tras ? 'dianteiro' : 'traseiro') + ' — é a geometria de Ackermann. Comprimento ' + Math.round(P.a * 1000) + ' mm.');
        reg('terminal' + nm, term, 'Terminal de direção (' + lad + ')', 'Pivô esférico (rótula): uma esfera de aço num olhal com graxa, protegida por coifa. Deixa a barra empurrar o braço em qualquer ângulo, inclusive com a suspensão subindo e descendo.');
        reg('pivo' + nm, pivInf, 'Pivô inferior (' + lad + ')', 'Articulação esférica entre a bandeja (ou o eixo) e a manga: ponto de baixo do eixo do pino-mestre.');
        reg('cubo' + nm, cubo, 'Cubo de roda (' + lad + ')', 'Gira sobre o rolamento na ponta de eixo; a roda é presa pelos prisioneiros e porcas.');
        reg('disco' + nm, disco, 'Disco de freio ventilado (' + lad + ')', 'Duas pistas com aletas entre elas (ventilação) e furos; gira com o cubo.');
        reg('pinca' + nm, pinca, 'Pinça de freio (' + lad + ')', 'Presa nas orelhas da manga: esterça junto, mas não gira com a roda. O flexível leva o fluido de freio; o sangrador tira o ar.');
        if (amort) reg('amort' + nm, amort, duplo ? 'Mola helicoidal e amortecedor (bandeja dupla, ' + lad + ')' : 'Amortecedor e mola (McPherson, ' + lad + ')', duplo ? 'Apoiados na bandeja inferior e no chassi; as bandejas guiam a manga, o conjunto mola-amortecedor só sustenta e amortece.' : 'O topo do amortecedor é o ponto de cima do eixo do pino-mestre; toda a perna gira com a direção sobre um rolamento no topo.');
        return { l, piv, q0, ax, pontaObj, rd, braco };
      });
      partes.mangas = mangas; partes.rodasF = rodasF;
      /* ── mecanismo ── */
      const pontaW = (m) => m.pontaObj.getWorldPosition(new T.Vector3());
      if (P.mec !== 'barra') {
        const yrP = yk - s * P.a * Math.cos(P.beta), hc = yrArm;
        const carcaca = new T.Mesh(new T.CylinderGeometry(P.cil ? 0.05 : 0.032, P.cil ? 0.05 : 0.032, 1, 24, 1, true), M.alu); ligar(carcaca, W3(-P.jr + 0.1, yrP, hc), W3(P.jr - 0.1, yrP, hc)); g.add(carcaca);
        const crem = new T.Group(); g.add(crem);
        const hasteC = haste(0.014, M.aco); ligar(hasteC, W3(-P.jr, yrP, hc), W3(P.jr, yrP, hc)); crem.add(hasteC);
        if (!P.cil) for (let i = 0; i < 26; i++) { const d = new T.Mesh(new T.BoxGeometry(0.006, 0.012, 0.02), M.aco); d.position.copy(W3(-P.jr * 0.55 - 0.08 + i * 0.0085, yrP, hc + 0.014)); crem.add(d); }
        else { const emb = new T.Mesh(new T.CylinderGeometry(0.046, 0.046, 0.03, 20), M.escuro); emb.rotation.z = Math.PI / 2; emb.position.copy(W3(0, yrP, hc)); crem.add(emb); }
        const jE = new T.Mesh(new T.SphereGeometry(0.024, 14, 10), M.junta), jD = jE.clone(); crem.add(jE); crem.add(jD); jE.position.copy(W3(-P.jr, yrP, hc)); jD.position.copy(W3(P.jr, yrP, hc));
        const coifas = [-1, 1].map(() => { const pts = []; for (let i = 0; i <= 16; i++) pts.push(new T.Vector2(0.026 + (i % 2) * 0.012, i / 16)); const m = new T.Mesh(new T.LatheGeometry(pts, 16), M.borracha); g.add(m); return m; });
        const barras = [-1, 1].map(() => { const m = haste(0.011, M.barra); g.add(m); return m; });
        reg('cremalheira', crem, P.cil ? 'Cilindro hidráulico de dupla haste' : 'Cremalheira', P.cil ? 'O volante comanda uma válvula (orbitrol) que manda óleo para um lado ou outro do pistão: a haste empurra as barras. Não há ligação mecânica com o volante.' : 'Barra dentada que desliza dentro da carcaça (translúcida). Cada grau do volante a move ' + f2(P.a * Math.cos(P.beta) / P.ratio * D2R * 1000) + ' mm.');
        reg('carcaca', carcaca, 'Carcaça da direção', 'Tubo de alumínio preso à travessa do chassi; aqui translúcido para ver a cremalheira.');
        reg('juntaAxial', jE, 'Junta axial (articulação interna)', 'Pivô esférico na ponta da cremalheira, protegido pela coifa (sanfona de borracha).');
        reg('barraE', barras[0], 'Barra axial (de direção)', 'Liga a cremalheira ao terminal do braço. Seu comprimento ajusta a convergência das rodas.');
        partes.crem = crem; partes.jE = jE; partes.jD = jD; partes.coifas = coifas; partes.barras = barras; partes.yrP = yrP; partes.hc = hc;
        if (!P.cil) {
          /* pinhão + coluna com 2 cardãs + volante */
          const xp = -P.jr * 0.55, pB = W3(xp, yrP, hc), rp = Math.max(0.009, P.a * Math.cos(P.beta) / P.ratio);
          const vx = P.vol[0], vh = P.vol[1], vy = yk - s * P.vol[2];
          const c1 = W3(xp, yrP - s * 0.05, hc + 0.22), c2 = W3(vx * 0.95, vy + s * 0.55, vh - 0.32), vC = W3(vx, vy, vh);
          const eixos = [[pB, c1], [c1, c2], [c2, vC]].map(([a, b]) => { const grp = new T.Group(); const d = new T.Vector3().subVectors(b, a); grp.position.copy(a); grp.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); g.add(grp); const gi = new T.Group(); grp.add(gi); const sh = haste(0.012, M.aco); sh.position.y = d.length() / 2; sh.scale.y = d.length(); gi.add(sh); const mk = new T.Mesh(new T.BoxGeometry(0.03, 0.02, 0.006), M.junta); mk.position.set(0.012, d.length() / 2, 0); gi.add(mk); return { grp, gi, L: d.length() }; });
          const pin = new T.Group(); eixos[0].gi.add(pin);
          const corpoP = new T.Mesh(new T.CylinderGeometry(rp, rp, 0.04, 14), M.aco); corpoP.position.y = 0.0; pin.add(corpoP);
          for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, d = new T.Mesh(new T.BoxGeometry(0.006, 0.04, 0.006), M.aco); d.position.set(Math.cos(a) * rp, 0, Math.sin(a) * rp); d.rotation.y = -a; pin.add(d); }
          const caixaP = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.09, 16), M.alu); caixaP.position.copy(pB); caixaP.quaternion.copy(eixos[0].grp.quaternion); g.add(caixaP);
          const cardas = [c1, c2].map((c) => { const cg = new T.Group(); cg.position.copy(c); g.add(cg); const cruz = new T.Group(); cg.add(cruz); [[0.05, 0.012, 0.012], [0.012, 0.012, 0.05]].forEach((dd) => cruz.add(new T.Mesh(new T.BoxGeometry(dd[0], dd[1], dd[2]), M.junta))); return cg; });
          /* garfos dos cardãs: um em cada eixo */
          eixos.forEach((ex, i) => { [0, 1].forEach((ponta2) => { if ((i === 0 && ponta2 === 0) || (i === 2 && ponta2 === 1)) return; const y = ponta2 ? ex.L - 0.02 : 0.02; [-1, 1].forEach((sg) => { const gf = new T.Mesh(new T.BoxGeometry(0.008, 0.04, 0.02), M.escuro); gf.position.set(sg * 0.024, y, 0); ex.gi.add(gf); }); }); });
          const vol = new T.Group(); eixos[2].gi.add(vol); vol.position.y = eixos[2].L;
          const aroV = new T.Mesh(new T.TorusGeometry(0.19, 0.016, 12, 40), M.volante); aroV.rotation.x = Math.PI / 2; vol.add(aroV);
          [0, 1, 2].forEach((i) => { const a = Math.PI / 2 + i * TAU / 3, ra = haste(0.012, M.volante); ligar(ra, new T.Vector3(0, 0, 0), new T.Vector3(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18)); vol.add(ra); });
          const cuboV = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 20), M.volante); vol.add(cuboV); const mkV = new T.Mesh(new T.BoxGeometry(0.02, 0.022, 0.04), new T.MeshStandardMaterial({ color: 0xf43f5e })); mkV.position.set(0, 0, -0.19); vol.add(mkV);
          reg('volante', vol, 'Volante', 'Gira ' + P.ratio + '× mais que as rodas (relação de direção ~' + P.ratio + ':1).');
          reg('cardas', cardas[0], 'Junta cardã (universal) superior', 'Cruzeta com 4 rolamentos de agulha: transmite a rotação entre dois eixos que não estão em linha. Com duas cardãs em fase, a velocidade de saída fica uniforme.');
          reg('cardai', cardas[1], 'Junta cardã inferior', 'A segunda cardã da coluna: permite desviar do motor e dos pedais e absorver um choque frontal (coluna colapsável).');
          reg('pinhao', pin, 'Pinhão', 'Engrenagem pequena (raio ~' + Math.round(rp * 1000) + ' mm) na ponta da coluna: engrena nos dentes da cremalheira e a empurra para o lado.');
          reg('coluna', eixos[2].gi, 'Coluna de direção', 'Eixo do volante, apoiado em rolamentos; o eixo intermediário liga as duas cardãs.');
          partes.eixosCol = eixos; partes.cardas = cardas;
        } else {
          const vol = new T.Group(); vol.position.copy(W3(P.vol[0], -s * P.vol[2] + 0, P.vol[1])); g.add(vol); vol.rotation.x = -0.6;
          const aroV = new T.Mesh(new T.TorusGeometry(0.16, 0.014, 12, 40), M.volante); aroV.rotation.x = Math.PI / 2; vol.add(aroV); const pom = new T.Mesh(new T.SphereGeometry(0.025, 12, 10), M.junta); pom.position.set(0.14, 0.03, 0); vol.add(pom);
          const orb2 = new T.Mesh(new T.BoxGeometry(0.12, 0.1, 0.12), M.escuro); orb2.position.y = -0.12; vol.add(orb2);
          reg('volante', vol, 'Volante com manopla e válvula orbitrol', 'Na empilhadeira o volante gira uma bomba dosadora (orbitrol), ligada ao cilindro só por mangueiras de óleo.');
          partes.volSolto = vol;
        }
      } else {
        /* eixo rígido: viga em I entre os pinos-mestres, barra de direção, caixa, braço Pitman e barra de ligação */
        const viga = new T.Mesh(new T.BoxGeometry(P.b - 0.1, 0.12, 0.08), M.escuro); viga.position.copy(W3(0, yk, h0 - 0.16 + 0.04)); g.add(viga);
        reg('eixo', viga, 'Eixo dianteiro rígido (viga em I)', 'Uma viga só, presa ao chassi por feixes de molas; nas pontas, os pinos-mestres.');
        const barraT = haste(0.02, M.barra); g.add(barraT); const bEnds = [new T.Mesh(new T.SphereGeometry(0.03, 12, 10), M.junta), new T.Mesh(new T.SphereGeometry(0.03, 12, 10), M.junta)]; bEnds.forEach((m) => g.add(m));
        reg('barraT', barraT, 'Barra de direção (barra de ligação transversal)', 'Liga os dois braços de direção. Com os braços inclinados forma o trapézio de Ackermann; o comprimento ajusta a convergência.');
        /* braço de comando na manga esquerda (para a frente) */
        const mE = mangas[0], K = kp(P, -1), cmd0 = W3(K[0] + 0.02, K[1] + s * 0.24, h0 + 0.1), cmdObj = new T.Object3D(); cmdObj.position.copy(cmd0.clone().sub(mE.piv.position)); mE.q0.add(cmdObj);
        const cmdBraco = haste(0.02, M.braco); ligar(cmdBraco, W3(K[0], K[1], h0 + 0.1).sub(mE.piv.position), cmdObj.position.clone()); mE.q0.add(cmdBraco);
        const box = new T.Mesh(new T.BoxGeometry(0.16, 0.2, 0.22), M.escuro); const xb = -xl - 0.08, yb = yk + s * 0.55, hb = h0 + 0.26; box.position.copy(W3(xb, yb, hb)); g.add(box);
        const pit = new T.Group(); pit.position.copy(W3(xb - 0.1, yb, hb)); g.add(pit); const pitB = haste(0.018, M.braco); ligar(pitB, new T.Vector3(0, 0, 0), new T.Vector3(0, -0.24, 0)); pit.add(pitB); const pitE = new T.Object3D(); pitE.position.set(0, -0.24, 0); pit.add(pitE);
        const drag = haste(0.018, M.barra); g.add(drag); const dEnds = [new T.Mesh(new T.SphereGeometry(0.028, 12, 10), M.junta), new T.Mesh(new T.SphereGeometry(0.028, 12, 10), M.junta)]; dEnds.forEach((m) => g.add(m));
        const vx = P.vol[0], vh = P.vol[1], vy = yk - s * P.vol[2];
        const col = haste(0.016, M.aco); ligar(col, W3(xb, yb, hb + 0.1), W3(vx, vy, vh)); g.add(col);
        const vol = new T.Group(); vol.position.copy(W3(vx, vy, vh)); const dcol = new T.Vector3().subVectors(W3(vx, vy, vh), W3(xb, yb, hb + 0.1)).normalize(); vol.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dcol); g.add(vol);
        const vgi = new T.Group(); vol.add(vgi); const aroV = new T.Mesh(new T.TorusGeometry(0.25, 0.018, 12, 44), M.volante); aroV.rotation.x = Math.PI / 2; vgi.add(aroV);
        [0, 1, 2, 3].forEach((i) => { const a = i * TAU / 4, ra = haste(0.012, M.volante); ligar(ra, new T.Vector3(0, 0, 0), new T.Vector3(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24)); vgi.add(ra); });
        const mkV = new T.Mesh(new T.BoxGeometry(0.02, 0.024, 0.04), new T.MeshStandardMaterial({ color: 0xf43f5e })); mkV.position.set(0, 0, -0.25); vgi.add(mkV);
        reg('caixa', box, 'Caixa de direção (rosca sem-fim e setor, hidráulica)', 'A rosca na ponta da coluna gira um setor dentado; o eixo do setor move o braço Pitman. Uma bomba hidráulica ajuda (direção hidráulica).');
        reg('pitman', pit, 'Braço Pitman', 'Sai da caixa de direção e balança para a frente e para trás.');
        reg('drag', drag, 'Barra de ligação longitudinal', 'Liga o braço Pitman ao braço de comando da manga esquerda; dois pivôs esféricos nas pontas.');
        reg('volante', vgi, 'Volante', 'Relação de direção ~' + P.ratio + ':1 (mais voltas que no carro: rodas maiores e mais pesadas).');
        const L0 = cmd0.distanceTo(pitE.getWorldPosition(new T.Vector3()));
        partes.barraT = barraT; partes.bEnds = bEnds; partes.cmdObj = cmdObj; partes.pit = pit; partes.pitE = pitE; partes.drag = drag; partes.dEnds = dEnds; partes.Ld = L0; partes.volGi = vgi;
      }
      /* linhas: eixos das rodas até o centro, prolongamento dos braços, círculos, centro */
      partes.lin = [linhaC(M.linha), linhaC(M.linha), linhaC(M.linha)];
      partes.ext = [-1, 1].map((l) => { const L2 = linhaC(M.linhaB), K = kp(P, l), T0 = ponta(P, l, 0), v = [T0[0] - K[0], T0[1] - K[1]], t = Math.abs(v[1]) > 1e-6 ? -K[1] / v[1] : 0, pa = L2.geometry.attributes.position; const a = W3(K[0], K[1], 0.01), b = W3(K[0] + v[0] * Math.max(0, t), K[1] + v[1] * Math.max(0, t), 0.01); pa.setXYZ(0, a.x, a.y, a.z); pa.setXYZ(1, b.x, b.y, b.z); pa.needsUpdate = true; L2.computeLineDistances(); return L2; });
      partes.circ = [0, 1, 2, 3].map(() => { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(97 * 3), 3)); const l = new T.Line(geo, M.circ); l.frustumCulled = false; g.add(l); return l; });
      const ctr = new T.Group(); const disco = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.02, 28), M.centro); ctr.add(disco); const poste = haste(0.01, M.centro); poste.scale.y = 0.6; poste.position.y = 0.3; ctr.add(poste); g.add(ctr); partes.ctr = ctr;
      reg('centro', ctr, 'Centro instantâneo de viragem', 'Onde os eixos das quatro rodas se cruzam: todas giram em círculos concêntricos em volta dele.');
      orb.alvo.copy(W3(0, yk - s * 0.45, 0.4)); orb.d = Math.max(3.0, P.L * 1.25); orb.yaw = P.tras ? 0.7 : -2.45; orb.pitch = 0.5;
    }
    /* rótulos e "ver de perto" */
    const info = box.querySelector('.info3d'), perto = box.querySelector('.perto');
    const ROT = { pincaE: 1, cuboE: 1, pivoSE: 1, volante: 1, pinhao: 1, cremalheira: 1, terminalE: 1, bracoE: 1, mangaE: 1, pivoE: 1, amortE: 1, cardas: 1, centro: 1, caixa: 1, pitman: 1, drag: 1, barraT: 1, eixo: 1, garfo: 1 };
    function montarRotulos() {
      rotulos.forEach((r) => r.el.remove()); rotulos.length = 0; perto.innerHTML = '';
      const tg = document.createElement('button'); tg.textContent = '🏷️ nomes'; tg.className = mostrarNomes ? 'on' : ''; tg.onclick = () => { mostrarNomes = !mostrarNomes; tg.classList.toggle('on', mostrarNomes); }; perto.appendChild(tg);
      const rx = document.createElement('button'); rx.textContent = '🩻 raio-X'; rx.className = raioX ? 'on' : ''; rx.title = 'Pneus e aros transparentes, sem as longarinas'; rx.dataset.rx = '1'; rx.onclick = () => setRaioX(!raioX); perto.appendChild(rx);
      const tudo = document.createElement('button'); tudo.textContent = '⤢ visão geral'; tudo.onclick = () => { focar(null); }; perto.appendChild(tudo);
      if (!st.P.moto && st.P.mec !== 'barra') { const su = document.createElement('button'); su.textContent = st.P.susp === 'duplo' ? '🔁 suspensão: bandeja dupla' : '🔁 suspensão: McPherson'; su.title = 'Troca a suspensão dianteira (McPherson ou bandeja dupla, de carro de corrida)'; su.onclick = () => { st.P.susp = st.P.susp === 'duplo' ? 'mcpherson' : 'duplo'; construir(); montarRotulos(); focar('mangaE'); }; perto.appendChild(su); }
      const cima = document.createElement('button'); cima.textContent = '⬇ de cima'; cima.title = 'Vista de cima, como a planta'; cima.onclick = () => { orb.yawTo = 0; orb.pitchTo = 1.45; orb.dTo = Math.max(5, st.P.L * 2.4); orb.alvoTo = W3(0, sgnS(st.P) * st.P.L / 2, 0); info.textContent = ''; }; perto.appendChild(cima);
      Object.keys(pecas).forEach((k) => {
        if (!ROT[k]) return; const p = pecas[k];
        const el = document.createElement('div'); el.className = 'rot3d'; el.textContent = p.nome.replace(/ \((esquerda|direita)\)/, ''); el.onclick = () => focar(k); box.appendChild(el); rotulos.push({ el, k });
        const b = document.createElement('button'); b.textContent = '🔍 ' + p.nome.replace(/ \((esquerda|direita)\)/, '').replace(/ \(.*\)$/, ''); b.onclick = () => focar(k); perto.appendChild(b);
      });
    }
    let mostrarNomes = true, raioX = false;
    function setRaioX(v) { raioX = !!v; [M.pneu, M.aro, M.sulco].forEach((m) => { m.opacity = raioX ? (m === M.sulco ? 0.08 : 0.16) : 1; m.depthWrite = !raioX; }); if (partes && partes.trilhos) partes.trilhos.forEach((t) => { t.visible = !raioX; }); const b = perto.querySelector('[data-rx]'); if (b) b.classList.toggle('on', raioX); }
    function focar(k) {
      raiz.updateMatrixWorld(true);
      if (!k) { const P = st.P; orb.alvoTo = W3(0, sgnS(P) * P.L * (P.moto ? 0.5 : 0.85), 0.4); orb.dTo = Math.max(3.0, P.L * 1.25); orb.pitchTo = 0.5; orb.yawTo = P.tras ? 0.7 : -2.45; info.textContent = ''; setRaioX(false); return; }
      const p = pecas[k]; if (!p) return;
      const bb = new T.Box3().setFromObject(p.obj), c = bb.getCenter(new T.Vector3()), r = Math.max(0.08, bb.getSize(new T.Vector3()).length() * 0.5);
      orb.alvoTo = c; orb.dTo = Math.max(0.28, r * 3.2);
      const lado = /(E|D)$/.test(k) && /^(manga|braco|terminal|pivo|cubo|disco|pinca|amort|pivoS)/.test(k) ? (k.slice(-1) === 'E' ? -1 : 1) : 0;
      if (lado) { setRaioX(true); orb.yawTo = lado < 0 ? 2.55 : -2.55; orb.pitchTo = 0.32; orb.dTo = Math.max(0.55, r * 2.6); }   /* peças de dentro da roda: vista pelo lado de dentro, pneu transparente */
      if (k === 'centro') { orb.dTo = Math.max(4, Math.abs(c.x) * 1.4); orb.pitchTo = 1.2; }
      info.innerHTML = '<b>' + esc(p.nome) + '</b><br>' + esc(p.desc);
    }
    /* interação: órbita, zoom, clique */
    const cvs = ren.domElement; let arr = null, moveu = 0;
    cvs.addEventListener('pointerdown', (e) => { if (e.button === 1) e.preventDefault(); arr = { x: e.clientX, y: e.clientY, yaw: orb.yaw, pitch: orb.pitch, pan: e.button === 2 || e.button === 1 || e.shiftKey, alvo: orb.alvo.clone() }; moveu = 0; cvs.setPointerCapture(e.pointerId); orb.alvoTo = null; orb.yawTo = null; orb.pitchTo = null; });
    cvs.addEventListener('pointermove', (e) => {
      if (!arr) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; moveu = Math.max(moveu, Math.abs(dx) + Math.abs(dy));
      if (arr.pan) { const dir = new T.Vector3(); cam.getWorldDirection(dir); const dir2 = new T.Vector3(-dir.z, 0, dir.x).normalize(), k = orb.d * 0.0016; orb.alvo.copy(arr.alvo).addScaledVector(dir2, -dx * k).add(new T.Vector3(0, dy * k, 0)); }
      else { orb.yaw = arr.yaw - dx * 0.008; orb.pitch = Math.max(-0.2, Math.min(1.52, arr.pitch + dy * 0.006)); }
    });
    cvs.addEventListener('pointerup', (e) => {
      const foi = arr; arr = null; if (!foi || moveu > 4) return;
      const r = cvs.getBoundingClientRect(), mm = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(mm, cam);
      const hit = rc.intersectObject(raiz, true).find((h) => h.object.userData.peca317); if (hit) focar(hit.object.userData.peca317);
    });
    cvs.addEventListener('contextmenu', (e) => e.preventDefault());
    cvs.addEventListener('wheel', (e) => { e.preventDefault(); orb.dTo = null; orb.d = Math.max(0.12, Math.min(40, orb.d * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); }, { passive: false });
    const setLinha = (l, a, b) => { const pa = l.geometry.attributes.position; pa.setXYZ(0, a.x, a.y, a.z); pa.setXYZ(1, b.x, b.y, b.z); pa.needsUpdate = true; l.computeLineDistances(); l.visible = true; };
    const setCirc = (l, c, r) => { const pa = l.geometry.attributes.position; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU; pa.setXYZ(i, c.x + Math.cos(a) * r, 0.012, c.z + Math.sin(a) * r); } pa.needsUpdate = true; l.computeLineDistances(); l.visible = true; };
    const m3 = {
      ativo: true,
      reconstruir() { if (partes) partes.P = null; },   /* reconstrução preguiçosa: no próximo quadro do 3D */
      focar,
      quadro() {
        const P = st.P, R = st.R; if (!partes || partes.P !== P) { construir(); montarRotulos(); }
        const w = Math.max(50, box.clientWidth), h = Math.max(50, box.clientHeight); if (cvs.width !== Math.round(w * ren.getPixelRatio()) || cvs.height !== Math.round(h * ren.getPixelRatio())) { ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
        const s = sgnS(P), an = analisar(P, R);
        if (P.moto) {
          partes.garfo.rotation.y = R.d;
          if (an && an.Xc != null && Math.abs(an.Xc) < 300) { const c = W3(an.Xc, 0, 0.011); partes.ctr.visible = true; partes.ctr.position.copy(c); setLinha(partes.lin[0], W3(0, P.L, 0.02), c); setLinha(partes.lin[1], W3(0, 0, 0.02), c); setCirc(partes.circ[0], c, Math.abs(an.Xc)); setCirc(partes.circ[1], c, Math.hypot(an.Xc, P.L)); }
          else { partes.ctr.visible = false; partes.lin.forEach((l) => { l.visible = false; }); partes.circ.forEach((l) => { l.visible = false; }); }
        } else {
          partes.mangas.forEach((m) => { const d = m.l < 0 ? R.dL : R.dR, ang = d / Math.max(0.5, m.ax.y); m.q0.quaternion.setFromAxisAngle(m.ax, ang); });
          const tE = partes.mangas[0].pontaObj.getWorldPosition(new T.Vector3()), tD = partes.mangas[1].pontaObj.getWorldPosition(new T.Vector3());
          if (P.mec !== 'barra') {
            partes.crem.position.set(R.u, 0, 0);
            const jE = partes.jE.getWorldPosition(new T.Vector3()), jD = partes.jD.getWorldPosition(new T.Vector3());
            ligar(partes.barras[0], jE, tE); ligar(partes.barras[1], jD, tD);
            const fimE = W3(-P.jr + 0.1, partes.yrP, partes.hc), fimD = W3(P.jr - 0.1, partes.yrP, partes.hc);
            [[fimE, jE], [fimD, jD]].forEach(([a, b], i) => { const cf = partes.coifas[i], d = new T.Vector3().subVectors(b, a); cf.position.copy(a); cf.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); cf.scale.set(1, Math.max(0.02, d.length() - 0.02), 1); });
            if (partes.eixosCol) partes.eixosCol.forEach((ex) => { ex.gi.rotation.y = -st.th; });
            if (partes.cardas) partes.cardas.forEach((c, i) => { c.quaternion.copy(partes.eixosCol[i + 1].grp.quaternion); c.children[0].rotation.y = -st.th; });
            if (partes.volSolto) partes.volSolto.rotation.y = st.th;
          } else {
            ligar(partes.barraT, tE, tD); partes.bEnds[0].position.copy(tE); partes.bEnds[1].position.copy(tD);
            /* braço Pitman: ângulo tal que a barra de ligação mantém o comprimento */
            const Q = partes.cmdObj.getWorldPosition(new T.Vector3()); let lo = -1.2, hi = 1.2; const f = (phi) => { partes.pit.rotation.x = phi; partes.pit.updateMatrixWorld(true); return partes.pitE.getWorldPosition(new T.Vector3()).distanceTo(Q) - partes.Ld; };
            let best = 0, bv = Infinity; for (let i = 0; i <= 48; i++) { const p2 = lo + (hi - lo) * i / 48, v = Math.abs(f(p2)); if (v < bv) { bv = v; best = p2; } } let a2 = best - 0.05, b2 = best + 0.05; for (let i = 0; i < 30; i++) { const m1 = a2 + (b2 - a2) / 3, m2 = b2 - (b2 - a2) / 3; if (Math.abs(f(m1)) < Math.abs(f(m2))) b2 = m2; else a2 = m1; } f((a2 + b2) / 2);
            const E = partes.pitE.getWorldPosition(new T.Vector3()); ligar(partes.drag, E, Q); partes.dEnds[0].position.copy(E); partes.dEnds[1].position.copy(Q);
            partes.volGi.rotation.y = -st.th;
          }
          /* rodas girando (só visual, ao "andar" na planta) */
          if (an && an.Xc != null && isFinite(an.Xc) && Math.abs(an.Xc) < 300) {
            const c = W3(an.Xc, 0, 0.011); partes.ctr.visible = true; partes.ctr.position.copy(c);
            const cE = centroRoda(P, -1, R.dL), cD = centroRoda(P, 1, R.dR);
            setLinha(partes.lin[0], W3(cE[0], cE[1], 0.015), W3(an.XL, 0, 0.015)); setLinha(partes.lin[1], W3(cD[0], cD[1], 0.015), W3(an.XR, 0, 0.015)); setLinha(partes.lin[2], W3(Math.min(an.Xc, -P.b) - 0.4, 0, 0.015), W3(Math.max(an.Xc, P.b) + 0.4, 0, 0.015));
            [[-P.b / 2 - P.e, 0], [P.b / 2 + P.e, 0], cE, cD].forEach((p, i) => setCirc(partes.circ[i], c, Math.hypot(p[0] - an.Xc, p[1])));
          } else { partes.ctr.visible = false; partes.lin.forEach((l) => { l.visible = false; }); partes.circ.forEach((l) => { l.visible = false; }); }
        }
        /* câmera */
        const k = 0.12; if (orb.alvoTo) orb.alvo.lerp(orb.alvoTo, k); if (orb.dTo) orb.d += (orb.dTo - orb.d) * k; if (orb.yawTo != null) orb.yaw += (orb.yawTo - orb.yaw) * k; if (orb.pitchTo != null) orb.pitch += (orb.pitchTo - orb.pitch) * k;
        cam.position.set(orb.alvo.x + Math.sin(orb.yaw) * Math.cos(orb.pitch) * orb.d, orb.alvo.y + Math.sin(orb.pitch) * orb.d, orb.alvo.z + Math.cos(orb.yaw) * Math.cos(orb.pitch) * orb.d); cam.lookAt(orb.alvo);
        cam.near = Math.max(0.005, orb.d * 0.02); cam.updateProjectionMatrix();
        ren.render(cena, cam);
        /* rótulos */
        /* rótulos sem sobreposição: os mais próximos da câmera primeiro; um rótulo que cairia sobre outro fica escondido */
        const ocup = [];
        rotulos.map((r) => { const p = pecas[r.k]; if (!p || !mostrarNomes || !p.obj.visible) return { r, v: null }; const v = new T.Box3().setFromObject(p.obj).getCenter(new T.Vector3()).project(cam); return { r, v }; })
          .sort((a, b) => (a.v ? a.v.z : 9) - (b.v ? b.v.z : 9))
          .forEach(({ r, v }) => {
            if (!v || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { r.el.style.display = 'none'; return; }
            const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, lw = r.el.textContent.length * 6.2 + 12, rect = [x - lw / 2, y - 26, x + lw / 2, y - 8];
            if (ocup.some((o) => !(rect[2] < o[0] || rect[0] > o[2] || rect[3] < o[1] || rect[1] > o[3]))) { r.el.style.display = 'none'; return; }
            ocup.push(rect); r.el.style.display = 'block'; r.el.style.left = x + 'px'; r.el.style.top = y + 'px';
          });
      },
      dispose() { try { raiz.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); Object.values(M).forEach((m) => m.dispose()); ren.dispose(); ren.forceContextLoss && ren.forceContextLoss(); } catch (e) { /* ignora */ } },
      _partes: () => partes, _cam: cam, _orb: orb, _pecas: pecas,
    };
    construir(); montarRotulos();
    return m3;
  }

  /* ════════════════ REGISTRO NA DOCUMENTAÇÃO DOS VEÍCULOS ════════════════ */
  const TIPOS = ['carro', 'onibus', 'caminhao-lixo', 'maquina-obra', 'trator', 'empilhadeira', 'motocicleta', 'paleteira'];
  function registrar() {
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    TIPOS.forEach((t) => {
      const tp = t === 'paleteira' ? 'empilhadeira' : t, ant = (window.ObjDocsEstudos[t] || []).filter((x) => !x._dir317);
      const L = [
        { _dir317: 1, rotulo: t === 'motocicleta' ? '🧭 Direção da moto (sem Ackermann)' : '🧭 Geometria de Ackermann (interativa)', titulo: 'Planta técnica interativa: gire o volante, veja o centro de viragem', abrir: () => abrir({ tipo: tp }) },
        { _dir317: 1, rotulo: '🔧 Mecanismo 3D da direção', titulo: 'Volante, coluna, cardãs, pinhão e cremalheira (ou caixa e Pitman), terminais, mangas — com "ver de perto"', abrir: () => abrir({ tipo: tp, vista: '3d' }) },
      ];
      if (t === 'motocicleta') L.push({ _dir317: 1, rotulo: '🏍️ Por que inclina na curva', abrir: () => abrir({ tipo: tp, vista: 'moto' }) });
      if (t !== 'paleteira') L.push({ _dir317: 1, rotulo: '💡 Farol alto × baixo', abrir: () => abrir({ tipo: tp, vista: 'farol' }) });
      L.push({ _dir317: 1, rotulo: '▶ Roteiro guiado', roteiro: true, titulo: 'A direção por dentro: braços, barras, cremalheira, centro de viragem e o mecanismo em 3D', abrir: (o2) => abrir({ tipo: tp, roteiro: true, voz: !!(o2 && o2.voz) }) });
      window.ObjDocsEstudos[t] = ant.concat(L);
    });
  }
  registrar();
  window.EstudoDirecao317 = { abrir, resolver, analisar, novoP, PRE, TXT, _J: () => J };
})();
