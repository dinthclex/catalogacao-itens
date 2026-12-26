/* =====================================================================================================================
 * js/objetos/estudo-papel-livro.js — [320ª rodada] MODO ESTUDO "Do tronco à folha, da folha ao livro" — window.EstudoPapelLivro320.
 *
 * Pedido verbatim: "Na documentação, semelhante ao que tem no objeto carro e cinematógrafo, no modo estudo, deve ser feita uma explicação do
 * processo de fabricação do papel e do livro, com desenhos 2D e 3D tão detalhado e explicativo quanto a sistemática da geometria de Ackermann
 * do objeto carro."
 * ABAS
 *  🌲 Do tronco à folha — a linha inteira em corte (toras → picador → digestor → branqueamento → caixa de entrada → mesa plana → prensas →
 *     secaria → calandra → bobina), a polpa correndo, o gráfico de SÓLIDOS (% de fibra) e de TEMPERATURA ao longo da máquina e a LUPA arrastável:
 *     onde ela está, a lupa mostra as fibras (soltas na água → entrelaçadas → prensadas → coladas por pontes de hidrogênio) e os números da etapa.
 *  🧪 Fibras e química — a parede da madeira (fibras de celulose coladas pela lignina) e o COZIMENTO KRAFT: tempo e temperatura em controles,
 *     o fator H (Vroom) somado de verdade e a lignina que sobra (nº kappa); a lignina some entre as fibras conforme cozinha.
 *  📜 História — linha do tempo clicável com desenhos: papiro (tiras cruzadas), pergaminho (pele esticada no bastidor), Cai Lun (105),
 *     Samarcanda (751), Xàtiva (séc. XII), Fabriano (1264: marca d'água), Gutenberg (c. 1455), Robert (1799), Fourdrinier (1806), pasta de
 *     madeira (1844), kraft (1879/1884), máquinas modernas.
 *  📐 Imposição e caderno — o "Ackermann" do livro: a folha impressa com 16 páginas (frente e verso) DOBRANDO passo a passo (controle
 *     contínuo, cada dobra gira em torno do vinco), os números saem da SIMULAÇÃO das dobras (não de uma tabela): o mesmo código diz onde cada
 *     página tem de ser impressa e de cabeça para baixo ou não. 4, 8 ou 16 páginas; depois o refile abre as páginas; marcas de colação.
 *  🧵 Encadernação — corte da lombada camada por camada (cadernos, costura, cola, gaze, kraft, cabeceado, guardas, papelão, revestimento,
 *     vinco) e o CASAMENTO animado (o miolo entra na capa).
 *  🏭 Fábricas em 3D e 📖 Livro em 3D — os mesmos modelos do cenário (Engine3D), funcionando, com "ver de perto", nomes e folhear.
 *  ▶ Roteiro guiado — percorre as etapas com a voz.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const E3 = () => window.Estudo320, L3 = () => window.Livro320;
  const PI = Math.PI, cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, suave = (p) => p * p * (3 - 2 * p);

  /* ═════════ 1. DO TRONCO À FOLHA ═════════ */
  const ETAPAS = [
    { id: 'toras', nome: 'Toras', solidos: 50, temp: 25, t: 'Toras de eucalipto (fibra curta ~1 mm) ou pinus (fibra longa ~3 mm), descascadas. A madeira tem ~50 % de água; da parte seca, ~45 % é celulose, ~25 % hemicelulose e ~25 % lignina.' },
    { id: 'picador', nome: 'Picador', solidos: 50, temp: 25, t: 'O picador corta as toras em cavacos de 2 a 3 cm. Pedaço pequeno e uniforme: o licor de cozimento entra por igual.' },
    { id: 'digestor', nome: 'Digestor', solidos: 12, temp: 165, t: 'Cozimento kraft: cavacos + licor branco (NaOH + Na₂S) a 150–170 °C por 1 a 3 h. A lignina dissolve; sobram as fibras. O licor negro vai para a caldeira de recuperação (energia + químicos de volta).' },
    { id: 'branqueamento', nome: 'Branqueamento', solidos: 10, temp: 70, t: 'Lavagem tira o licor; estágios com oxigênio, dióxido de cloro e peróxido tiram a lignina que sobrou (a cor). Depois, a refinação "escova" as fibras para que se liguem melhor.' },
    { id: 'caixa', nome: 'Caixa de entrada', solidos: 0.6, temp: 45, t: 'A polpa é diluída: ~0,2 a 1 % de fibra e 99 % de água. Sai pelo lábio em jato uniforme, na largura toda da máquina — se a mistura fosse grossa, a folha sairia com flocos.' },
    { id: 'mesa', nome: 'Mesa plana (tela)', solidos: 20, temp: 45, t: 'A tela sem fim corre; a água escorre pela gravidade, pelos foils e pelas caixas de vácuo; as fibras se entrelaçam deitadas na direção da máquina (o "sentido da fibra" do papel). Sai com ~20 % de sólidos.' },
    { id: 'prensas', nome: 'Prensas', solidos: 45, temp: 50, t: 'Rolos apertam a folha entre feltros que levam a água: de ~20 % para ~40–50 % de sólidos. Tirar água prensando gasta muito menos energia do que evaporar.' },
    { id: 'secaria', nome: 'Secaria', solidos: 93, temp: 110, t: 'Cilindros aquecidos por vapor por dentro. Ao secar, as fibras se aproximam e se colam por pontes de hidrogênio — é isso que dá resistência ao papel, sem cola nenhuma. Sai com ~90–95 % de sólidos.' },
    { id: 'calandra', nome: 'Calandra', solidos: 94, temp: 60, t: 'Cilindros polidos apertam a folha: espessura uniforme e superfície lisa para a impressão.' },
    { id: 'bobina', nome: 'Enroladeira (bobina)', solidos: 94, temp: 35, t: 'A folha contínua, a dezenas de km/h (máquinas modernas passam de 1 500 m/min), forma bobinas de toneladas, depois cortadas em bobinas menores ou em folhas (resmas).' },
  ];
  function tronco(api) {
    const { D, controles, texto } = { D: E3().D, controles: E3().controles, texto: api.texto };
    const st = E3().tela2D(api, desenharTronco, {
      aoArrastar: (x, y, s) => { s.lupa = cl(x / s.W, 0.02, 0.98); s.auto = false; },
      aoClicar: (x, y, s) => { s.lupa = cl(x / s.W, 0.02, 0.98); s.auto = false; },
    });
    st.lupa = 0.05; st.auto = false; st.ultima = -1;
    controles(api, [['botao', '▶ Percorrer a linha', () => { st.lupa = 0.02; st.auto = true; st.ultima = -1; }], ['botao', '⏸', () => { st.auto = false; }], ['span', '<span style="opacity:.75">Arraste ou clique na linha para mover a lupa.</span>']]);
    st.mudou = (e) => { texto('<b>' + e.nome + '</b> — ' + e.t + ' <br><span style="opacity:.8">Sólidos ≈ ' + String(e.solidos).replace('.', ',') + ' % · temperatura ≈ ' + e.temp + ' °C</span>', st.auto ? e.nome + '. ' + e.t : null); };
    return st;
  }
  function desenharTronco(g, W, H, t, dt, st) {
    const D = E3().D; st.W = W; st.H = H;
    if (st.auto) { st.lupa = Math.min(0.98, st.lupa + dt * 0.035); if (st.lupa >= 0.98) st.auto = false; }
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const yb = H * 0.56, n = ETAPAS.length, cw = W / n;
    /* piso */
    g.fillStyle = '#1e293b'; g.fillRect(0, yb + 40, W, 6);
    const desenho = {
      toras: (x, w) => { g.fillStyle = '#8a5a33'; for (let i = 0; i < 6; i++) { const cx = x + w * 0.3 + (i % 3) * 16, cy = yb + 30 - Math.floor(i / 3) * 14; g.beginPath(); g.arc(cx, cy, 8, 0, 2 * PI); g.fill(); g.strokeStyle = '#c69c6d'; g.beginPath(); g.arc(cx, cy, 4, 0, 2 * PI); g.stroke(); } },
      picador: (x, w) => { g.fillStyle = '#1d4ed8'; g.fillRect(x + w * 0.25, yb, w * 0.5, 40); g.save(); g.translate(x + w / 2, yb + 18); g.rotate(t * 6); g.strokeStyle = '#e5e7eb'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(14, 0); g.stroke(); } g.restore(); g.fillStyle = '#c9a46a'; for (let i = 0; i < 6; i++) g.fillRect(x + w * 0.7 + ((t * 30 + i * 9) % 25), yb + 30 + (i % 3) * 3, 4, 3); },
      digestor: (x, w) => { const cx = x + w / 2; g.fillStyle = '#94a3b8'; g.fillRect(cx - 14, yb - 120, 28, 160); g.beginPath(); g.arc(cx, yb - 120, 14, PI, 0); g.fill(); g.fillStyle = 'rgba(120,70,20,.85)'; const nv = (Math.sin(t) * 0.5 + 0.5) * 20; g.fillRect(cx - 11, yb - 110 + nv, 22, 146 - nv); g.fillStyle = '#fbbf24'; for (let i = 0; i < 6; i++) { const yy = yb - 100 + ((t * 25 + i * 24) % 140); g.fillRect(cx - 8 + (i % 3) * 6, yb - 100 + (yy - yb + 100), 4, 3); } D.rot(g, '160 °C', cx, yb - 140, { tam: 11, cor: '#fca5a5' }); },
      branqueamento: (x, w) => { ['#cbd5e1', '#f1f5f9', '#f8fafc'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + 6 + i * (w - 12) / 3, yb - 50, (w - 12) / 3 - 4, 90); }); },
      caixa: (x, w) => { g.fillStyle = '#1d4ed8'; g.fillRect(x + w * 0.3, yb - 20, w * 0.4, 50); g.fillStyle = 'rgba(147,197,253,.9)'; g.beginPath(); g.moveTo(x + w * 0.7, yb + 20); g.quadraticCurveTo(x + w * 0.9, yb + 22, x + w, yb + 26); g.lineTo(x + w, yb + 28); g.quadraticCurveTo(x + w * 0.9, yb + 25, x + w * 0.7, yb + 24); g.fill(); },
      mesa: (x, w) => { g.fillStyle = '#15803d'; g.fillRect(x, yb + 28, w, 4); g.strokeStyle = 'rgba(200,230,255,.6)'; for (let i = 0; i < 12; i++) { const xx = x + ((i * w / 12 + t * 40) % w); g.beginPath(); g.moveTo(xx, yb + 28); g.lineTo(xx, yb + 32); g.stroke(); } g.fillStyle = '#60a5fa'; for (let i = 0; i < 10; i++) { const xx = x + (i * 11.3) % w, yy = yb + 34 + ((t * 60 + i * 7) % 24); g.fillRect(xx, yy, 2, 4); } },
      prensas: (x, w) => { [0.3, 0.7].forEach((f) => { [yb + 18, yb + 42].forEach((yy, j) => { g.fillStyle = j ? '#111827' : '#e5e7eb'; g.beginPath(); g.arc(x + w * f, yy, 11, 0, 2 * PI); g.fill(); }); }); g.fillStyle = '#334155'; g.fillRect(x, yb + 28, w, 4); },
      secaria: (x, w) => { g.fillStyle = 'rgba(148,163,184,.25)'; g.fillRect(x, yb - 30, w, 85); for (let i = 0; i < 4; i++) { g.fillStyle = '#d1d5db'; g.beginPath(); g.arc(x + 10 + i * (w - 20) / 3, yb + (i % 2 ? -8 : 26), 10, 0, 2 * PI); g.fill(); } g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 5; i++) { const yy = yb - 30 - ((t * 20 + i * 9) % 30); g.beginPath(); g.arc(x + w * (0.2 + i * 0.15), yy, 4, 0, 2 * PI); g.fill(); } },
      calandra: (x, w) => { for (let i = 0; i < 4; i++) { g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(x + w / 2, yb - 20 + i * 20, 9, 0, 2 * PI); g.fill(); } },
      bobina: (x, w) => { const r = 10 + ((t * 2) % 22); g.fillStyle = '#f5f5f4'; g.beginPath(); g.arc(x + w / 2, yb + 18, r, 0, 2 * PI); g.fill(); g.strokeStyle = '#a8a29e'; g.beginPath(); g.arc(x + w / 2, yb + 18, r * 0.6, 0, 2 * PI); g.stroke(); },
    };
    ETAPAS.forEach((e, i) => { const x = i * cw; if (desenho[e.id]) desenho[e.id](x, cw); D.rot(g, e.nome, x + cw / 2, yb + 62, { tam: 10.5, cor: '#cbd5e1' }); });
    /* a folha correndo da caixa até a bobina */
    g.strokeStyle = '#f5f5f4'; g.lineWidth = 2; g.beginPath(); g.moveTo(cw * 4.9, yb + 27); g.lineTo(cw * 9.5, yb + 27); g.stroke();
    /* gráfico: sólidos (verde) e temperatura (laranja) */
    const gy0 = 28, gh = H * 0.2;
    g.fillStyle = 'rgba(15,23,42,.9)'; g.fillRect(0, gy0 - 8, W, gh + 16);
    const curva = (k, max, cor, rot) => { g.strokeStyle = cor; g.lineWidth = 2; g.beginPath(); ETAPAS.forEach((e, i) => { const x = (i + 0.5) * cw, y = gy0 + gh - (e[k] / max) * gh; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); D.rot(g, rot, 8, gy0 + (k === 'temp' ? 2 : 16), { tam: 11, cor, al: 'left' }); };
    curva('solidos', 100, '#4ade80', 'sólidos (% de fibra)'); curva('temp', 180, '#fb923c', 'temperatura (°C)');
    /* lupa */
    const lx = st.lupa * W, i = cl(Math.floor(st.lupa * n), 0, n - 1), e = ETAPAS[i];
    if (i !== st.ultima) { st.ultima = i; if (st.mudou) st.mudou(e); }
    g.strokeStyle = '#facc15'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(lx, gy0 - 8); g.lineTo(lx, yb + 48); g.stroke(); g.setLineDash([]);
    const R = Math.min(70, H * 0.17), cx = cl(lx, R + 6, W - R - 6), cy = H - R - 8;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 2 * PI); g.clip();
    const f = e.solidos / 100, dens = e.id === 'toras' || e.id === 'picador' ? 1 : f, agua = 1 - dens;
    g.fillStyle = agua > 0.5 ? '#1e3a5f' : agua > 0.3 ? '#2a4a6a' : '#3f3a30'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    const nf = e.id === 'digestor' || e.id === 'toras' || e.id === 'picador' ? 24 : 12 + Math.round(dens * 70);
    for (let k = 0; k < nf; k++) { const a = (k * 2.39996) + (e.id === 'mesa' ? 0.2 : 0), rr = R * Math.sqrt(((k * 0.618) % 1)), x0 = cx + Math.cos(a) * rr, y0 = cy + Math.sin(a) * rr, ang = dens > 0.3 ? (k % 2 ? 0.15 : -0.12) + Math.sin(k) * 0.5 : k * 1.3, L = 22 + (k % 4) * 6;
      g.strokeStyle = e.id === 'toras' || e.id === 'picador' ? '#c69c6d' : '#f1ede4'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0 - Math.cos(ang) * L / 2, y0 - Math.sin(ang) * L / 2); g.lineTo(x0 + Math.cos(ang) * L / 2, y0 + Math.sin(ang) * L / 2); g.stroke(); }
    if (e.id === 'toras' || e.id === 'picador' || e.id === 'digestor') { g.strokeStyle = e.id === 'digestor' ? 'rgba(120,60,10,' + (0.6 - 0.4 * ((t * 0.2) % 1)) + ')' : 'rgba(120,60,10,.75)'; g.lineWidth = 5; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(cx - R, cy - R + k * R / 4); g.lineTo(cx + R, cy - R + k * R / 4 + 6); g.stroke(); } }
    if (agua > 0.5) { g.fillStyle = 'rgba(96,165,250,.45)'; for (let k = 0; k < 18; k++) { g.beginPath(); g.arc(cx - R + ((k * 37 + t * 20) % (2 * R)), cy - R + ((k * 53) % (2 * R)), 2.5, 0, 2 * PI); g.fill(); } }
    g.restore(); g.strokeStyle = '#facc15'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, 0, 2 * PI); g.stroke();
    D.rot(g, '🔍 ' + e.nome + ' — ' + String(e.solidos).replace('.', ',') + ' % de fibra', cx, cy - R - 10, { tam: 12, peso: 'bold', fundo: 'rgba(2,6,23,.85)', cor: '#fde68a' });
    D.rot(g, e.id === 'toras' || e.id === 'picador' ? 'madeira: fibras presas pela lignina (marrom)' : e.id === 'digestor' ? 'a lignina se dissolve; as fibras se soltam' : agua > 0.5 ? 'fibras soltas na água' : e.id === 'prensas' ? 'fibras apertadas, água saindo' : 'fibras coladas (pontes de hidrogênio)', cx, cy + R + 2 < H ? cy + R - 10 : cy, { tam: 10.5, fundo: 'rgba(2,6,23,.8)' });
  }

  /* ═════════ 2. FIBRAS E QUÍMICA (cozimento kraft) ═════════ */
  function fibras(api) {
    const C = E3().controles, st = E3().tela2D(api, (g, W, H, t, dt, s) => desenharFibras(g, W, H, t, dt, s));
    st.T = 165; st.tMax = 120; st.min = 0; st.cozinhando = false; st.H = 0; st.curva = [];
    C(api, [['range', 'Temperatura', 140, 180, 1, 165, (v) => { st.T = v; }, (v) => v + ' °C'], ['range', 'Tempo de cozimento', 30, 240, 10, 120, (v) => { st.tMax = v; }, (v) => v + ' min'], ['botao', '▶ Cozinhar', () => { st.min = 0; st.H = 0; st.curva = []; st.cozinhando = true; }], ['botao', '⟲', () => { st.min = 0; st.H = 0; st.curva = []; st.cozinhando = false; }]]);
    api.texto('<b>Fator H</b> (Vroom, 1957) junta tempo e temperatura num número só: soma, minuto a minuto, a velocidade relativa da reação, <i>e</i>^(43,2 − 16 113 / T) (T em kelvin; vale 1 a 100 °C). Quanto maior o H, mais lignina sai. Aqui a lignina que sobra segue L = 25 % · e^(−H / 600) (modelo didático; o número kappa ≈ lignina % / 0,15). Em fábricas: H ≈ 800–2 000, kappa ≈ 15–30 na polpa marrom.');
    return st;
  }
  function desenharFibras(g, W, H, t, dt, st) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    if (st.cozinhando && st.min < st.tMax) { const passo = dt * 30; st.min = Math.min(st.tMax, st.min + passo); const TK = st.T + 273.15; st.H += Math.exp(43.2 - 16113 / TK) * passo / 60; st.curva.push([st.min, st.H]); if (st.min >= st.tMax) st.cozinhando = false; }
    const lig = 25 * Math.exp(-st.H / 600), f = lig / 25;
    /* parede da madeira: fibras (tubos) com lignina entre elas */
    const x0 = 20, y0 = 30, w = W * 0.52, h = H - 60, nf = 7;
    g.fillStyle = 'rgba(120,60,10,' + (0.85 * f).toFixed(3) + ')'; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < nf; i++) { const fx = x0 + 12 + i * (w - 24) / nf, sep = (1 - f) * 6 * Math.sin(i * 1.7 + t); g.fillStyle = '#f1ede4'; D.caixa(g, fx + sep, y0 + 8, (w - 24) / nf - 10, h - 16, '#efe9dc', '#cbbf9f', 14); g.fillStyle = '#0b1220'; D.caixa(g, fx + sep + 10, y0 + 22, (w - 24) / nf - 30, h - 44, '#1f2937', null, 10); for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(160,140,100,.5)'; g.beginPath(); g.moveTo(fx + sep + 4, y0 + 20 + k * (h - 40) / 9); g.lineTo(fx + sep + (w - 24) / nf - 14, y0 + 30 + k * (h - 40) / 9); g.stroke(); } }
    D.rot(g, 'fibras de celulose (parede celular, lúmen escuro no meio)', x0 + w / 2, y0 - 12, { tam: 11.5, cor: '#e2e8f0' });
    D.rot(g, 'lignina entre as fibras: ' + lig.toFixed(1).replace('.', ',') + ' %', x0 + w / 2, y0 + h + 16, { tam: 12, cor: '#fbbf24', peso: 'bold' });
    /* gráfico H × tempo e lignina */
    const gx = W * 0.58, gw = W * 0.38, gy = 40, gh = H * 0.5;
    g.strokeStyle = '#475569'; g.strokeRect(gx, gy, gw, gh);
    const Hmax = Math.max(800, st.H * 1.1);
    g.strokeStyle = '#fb923c'; g.lineWidth = 2; g.beginPath(); st.curva.forEach(([m, h2], i) => { const x = gx + (m / 240) * gw, y = gy + gh - (h2 / Hmax) * gh; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    g.strokeStyle = '#4ade80'; g.beginPath(); st.curva.forEach(([m, h2], i) => { const x = gx + (m / 240) * gw, y = gy + gh - (25 * Math.exp(-h2 / 600) / 25) * gh; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    D.rot(g, 'fator H (laranja) e lignina (verde) × tempo (0–240 min)', gx + gw / 2, gy - 12, { tam: 11, cor: '#cbd5e1' });
    D.rot(g, 'T = ' + st.T + ' °C · ' + Math.round(st.min) + ' min · H = ' + Math.round(st.H) + ' · kappa ≈ ' + Math.round(lig / 0.15), gx + gw / 2, gy + gh + 22, { tam: 13, peso: 'bold', cor: '#f8fafc' });
    D.quebrar(g, st.H < 300 ? 'Ainda cru: a lignina segura as fibras juntas (cavaco duro).' : st.H < 900 ? 'Cozinhando: a lignina vai para o licor (que escurece — o licor negro).' : 'Polpa: as fibras se soltam; o que sobra de lignina sai no branqueamento.', gx, gy + gh + 44, gw, 16, { tam: 12, cor: '#cbd5e1' });
  }

  /* ═════════ 3. HISTÓRIA ═════════ */
  const MARCOS = [
    { a: '≈3000 a.C.', t: 'Papiro (Egito)', d: 'Tiras do caule do papiro postas em duas camadas cruzadas, prensadas e secas; as folhas eram coladas em rolos de vários metros, lidos desenrolando de um lado e enrolando do outro.', des: 'papiro' },
    { a: 'séc. II a.C.', t: 'Pergaminho', d: 'Pele de ovelha, cabra ou bezerro, limpa em cal, esticada no bastidor e raspada. Aguenta dobra e costura: com ele surge o códice (cadernos costurados), a forma do livro.', des: 'pergaminho' },
    { a: '105', t: 'Cai Lun (China)', d: 'Fibras de casca de amoreira, cânhamo, trapos e redes, batidas em água, recolhidas numa peneira e secas: o papel.', des: 'peneira' },
    { a: '751', t: 'Samarcanda', d: 'O papel chega ao mundo islâmico; Bagdá e Damasco produzem papel de trapos de linho.', des: 'peneira' },
    { a: 'séc. XII', t: 'Xàtiva (Península Ibérica)', d: 'Primeiros moinhos de papel da Europa, movidos a água.', des: 'moinho' },
    { a: '1264', t: 'Fabriano (Itália)', d: 'Martelos (pilões) movidos a água, colagem com gelatina animal e a marca d’água (filigrana): um arame no molde afina o papel ali.', des: 'filigrana' },
    { a: 'c. 1455', t: 'Gutenberg', d: 'Tipos móveis de metal, tinta à base de óleo e a prensa de parafuso: o livro impresso.', des: 'prensa' },
    { a: '1799', t: 'Louis-Nicolas Robert', d: 'Patente da máquina de papel contínuo: uma tela sem fim recebe a polpa — a folha não é mais feita uma a uma.', des: 'maquina' },
    { a: '1806', t: 'Irmãos Fourdrinier', d: 'Aperfeiçoam e produzem a máquina na Inglaterra; até hoje a mesa plana se chama Fourdrinier.', des: 'maquina' },
    { a: '1844', t: 'Pasta de madeira', d: 'Friedrich Keller desfibra madeira numa pedra de moer: a madeira começa a substituir os trapos.', des: 'tora' },
    { a: '1879', t: 'Processo kraft', d: 'Carl Dahl cozinha a madeira com sulfeto de sódio: polpa forte (kraft = "força" em alemão e sueco); hoje é o processo mais usado.', des: 'digestor' },
    { a: 'hoje', t: 'Máquinas modernas', d: 'Máquinas com 10 m de largura passam de 1 500 m/min; a fibra reciclada é parte grande da produção.', des: 'maquina' },
  ];
  function historia(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desenharHistoria(g, W, H, t, s), { aoClicar: (x, y, s) => { const i = Math.round((x - 40) / ((s.W - 80) / (MARCOS.length - 1))); if (i >= 0 && i < MARCOS.length) { s.sel = i; mostrar(); } } });
    st.sel = 0;
    const mostrar = () => { const m = MARCOS[st.sel]; api.texto('<b>' + m.a + ' — ' + m.t + '</b>: ' + m.d, api.voz() ? m.t + '. ' + m.d : null); };
    E3().controles(api, [['botao', '◀', () => { st.sel = Math.max(0, st.sel - 1); mostrar(); }], ['botao', '▶', () => { st.sel = Math.min(MARCOS.length - 1, st.sel + 1); mostrar(); }], ['span', '<span style="opacity:.75">Clique num marco da linha do tempo.</span>']]);
    mostrar(); return st;
  }
  function desenharHistoria(g, W, H, t, st) {
    const D = E3().D; st.W = W; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const y = H - 60, x0 = 40, passo = (W - 80) / (MARCOS.length - 1);
    g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(W - 40, y); g.stroke();
    MARCOS.forEach((m, i) => { const x = x0 + i * passo, on = i === st.sel; g.fillStyle = on ? '#facc15' : '#64748b'; g.beginPath(); g.arc(x, y, on ? 8 : 5, 0, 2 * PI); g.fill(); D.rot(g, m.a, x, y + 18, { tam: 10, cor: on ? '#fde68a' : '#94a3b8' }); D.rot(g, m.t, x, y + 32 + (i % 2) * 13, { tam: 9.5, cor: on ? '#f8fafc' : '#64748b' }); });
    /* desenho do marco escolhido */
    const m = MARCOS[st.sel], cx = W / 2, cy = (y - 30) / 2 + 10, s = Math.min(W, y) * 0.32;
    g.save(); g.translate(cx, cy);
    const des = {
      papiro: () => { for (let i = -5; i <= 5; i++) { g.fillStyle = 'rgba(205,180,120,.95)'; g.fillRect(i * s * 0.12, -s * 0.6, s * 0.1, s * 1.2); } for (let i = -5; i <= 5; i++) { g.fillStyle = 'rgba(190,160,100,.7)'; g.fillRect(-s * 0.65, i * s * 0.11, s * 1.3, s * 0.09); } D.rot(g, 'tiras verticais + horizontais, prensadas', 0, s * 0.75, { tam: 11 }); },
      pergaminho: () => { g.strokeStyle = '#8a5a33'; g.lineWidth = 6; g.strokeRect(-s * 0.7, -s * 0.6, s * 1.4, s * 1.2); g.fillStyle = '#e9dcc0'; g.beginPath(); g.ellipse(0, 0, s * 0.55, s * 0.45, 0, 0, 2 * PI); g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.45); g.lineTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.6); g.stroke(); } D.rot(g, 'pele esticada no bastidor', 0, s * 0.75, { tam: 11 }); },
      peneira: () => { g.fillStyle = '#1e3a5f'; g.fillRect(-s * 0.7, -s * 0.2, s * 1.4, s * 0.6); const yy = Math.sin(t * 1.5) * s * 0.25 - s * 0.2; g.strokeStyle = '#c9a56a'; g.lineWidth = 4; g.strokeRect(-s * 0.4, yy - s * 0.05, s * 0.8, s * 0.1); g.strokeStyle = 'rgba(201,165,106,.6)'; g.lineWidth = 1; for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(i * s * 0.05, yy - s * 0.05); g.lineTo(i * s * 0.05, yy + s * 0.05); g.stroke(); } D.rot(g, 'a peneira mergulha na tina e recolhe as fibras', 0, s * 0.75, { tam: 11 }); },
      moinho: () => { g.save(); g.rotate(t); g.strokeStyle = '#8a5a33'; g.lineWidth = 5; for (let i = 0; i < 8; i++) { g.rotate(PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 0.5, 0); g.stroke(); } g.restore(); g.fillStyle = '#60a5fa'; g.fillRect(-s * 0.8, s * 0.45, s * 1.6, s * 0.1); D.rot(g, 'roda d’água movendo os pilões', 0, s * 0.75, { tam: 11 }); },
      filigrana: () => { g.fillStyle = '#f1ead8'; g.fillRect(-s * 0.5, -s * 0.65, s, s * 1.3); g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 2); g.strokeStyle = '#7c6f64'; g.lineWidth = 6; g.beginPath(); g.arc(0, -s * 0.05, s * 0.18, 0, 2 * PI); g.moveTo(0, s * 0.13); g.lineTo(0, s * 0.4); g.stroke(); g.globalAlpha = 1; D.rot(g, 'marca d’água: aparece contra a luz', 0, s * 0.8, { tam: 11 }); },
      prensa: () => { g.fillStyle = '#6b4423'; g.fillRect(-s * 0.45, -s * 0.6, s * 0.12, s * 1.2); g.fillRect(s * 0.33, -s * 0.6, s * 0.12, s * 1.2); g.fillRect(-s * 0.45, -s * 0.62, s * 0.9, s * 0.12); const yy = -s * 0.25 + Math.max(0, Math.sin(t * 1.6)) * s * 0.18; g.fillRect(-s * 0.3, yy, s * 0.6, s * 0.08); g.fillStyle = '#374151'; g.fillRect(-s * 0.06, -s * 0.5, s * 0.12, yy + s * 0.5); g.fillStyle = '#e9dcc0'; g.fillRect(-s * 0.32, s * 0.02, s * 0.64, s * 0.05); D.rot(g, 'a platina desce sobre o papel e os tipos', 0, s * 0.8, { tam: 11 }); },
      maquina: () => { g.fillStyle = '#15803d'; g.fillRect(-s * 0.8, 0, s * 0.8, s * 0.06); for (let i = 0; i < 5; i++) { g.fillStyle = '#d1d5db'; g.beginPath(); g.arc(s * 0.1 + i * s * 0.16, i % 2 ? -s * 0.1 : s * 0.1, s * 0.07, 0, 2 * PI); g.fill(); } g.fillStyle = '#f5f5f4'; g.beginPath(); g.arc(s * 0.95, 0, s * (0.08 + ((t * 0.2) % 0.12)), 0, 2 * PI); g.fill(); D.rot(g, 'tela sem fim → prensas → secaria → bobina', 0, s * 0.75, { tam: 11 }); },
      tora: () => { g.fillStyle = '#8a5a33'; g.fillRect(-s * 0.6, -s * 0.15, s * 0.9, s * 0.3); g.fillStyle = '#9ca3af'; g.beginPath(); g.arc(s * 0.45, 0, s * 0.3, 0, 2 * PI); g.fill(); D.rot(g, 'a tora contra a pedra de moer (pasta mecânica)', 0, s * 0.75, { tam: 11 }); },
      digestor: () => { g.fillStyle = '#94a3b8'; g.fillRect(-s * 0.15, -s * 0.6, s * 0.3, s * 1.1); g.fillStyle = 'rgba(120,70,20,.85)'; g.fillRect(-s * 0.12, -s * 0.3, s * 0.24, s * 0.78); D.rot(g, 'cavacos + licor branco, 150–170 °C', 0, s * 0.75, { tam: 11 }); },
    };
    (des[m.des] || des.maquina)(); g.restore();
    D.rot(g, m.a + ' — ' + m.t, W / 2, 18, { tam: 15, peso: 'bold', cor: '#fde68a' });
  }

  /* ═════════ 4. IMPOSIÇÃO: SIMULAÇÃO DAS DOBRAS ═════════ */
  /** folha de cols × rows painéis; dobras = [{ eixo: 'v'|'h', linha }] (vinco vertical/horizontal; a metade de MENOR coordenada vira por cima da outra).
   *  Devolve, para cada painel, a página da FRENTE e do VERSO e se a página é impressa de cabeça para baixo. */
  function simular(cols, rows, dobras) {
    const P = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) P.push({ c, r, x: c + 0.5, y: r + 0.5, face: 1, sx: 1, sy: 1 });
    const pilhas = new Map(); P.forEach((p) => pilhas.set(p.x + ',' + p.y, [p]));
    const hist = [P.map((p) => ({ x: p.x, y: p.y, face: p.face, sy: p.sy, sx: p.sx }))];
    dobras.forEach((d) => {
      const novas = new Map();
      pilhas.forEach((pil, k) => { const [x, y] = k.split(',').map(Number), mexe = d.eixo === 'v' ? x < d.linha : y < d.linha; if (!mexe) { const k2 = k; novas.set(k2, (novas.get(k2) || []).concat(pil)); } });
      pilhas.forEach((pil, k) => { const [x, y] = k.split(',').map(Number), mexe = d.eixo === 'v' ? x < d.linha : y < d.linha; if (!mexe) return;
        const x2 = d.eixo === 'v' ? 2 * d.linha - x : x, y2 = d.eixo === 'h' ? 2 * d.linha - y : y, k2 = x2 + ',' + y2;
        const vira = pil.slice().reverse(); vira.forEach((p) => { p.x = x2; p.y = y2; p.face *= -1; if (d.eixo === 'v') p.sx *= -1; else p.sy *= -1; });
        novas.set(k2, vira.concat(novas.get(k2) || [])); });
      pilhas.clear(); novas.forEach((v, k) => pilhas.set(k, v));
      hist.push(P.map((p) => ({ x: p.x, y: p.y, face: p.face, sy: p.sy, sx: p.sx })));
    });
    /* a pilha final, de cima para baixo: o painel i mostra a página 2i+1 para cima e 2i+2 para baixo */
    const pil = Array.from(pilhas.values())[0] || [];
    pil.forEach((p, i) => { const cima = 2 * i + 1, baixo = 2 * i + 2; p.frente = p.face > 0 ? cima : baixo; p.verso = p.face > 0 ? baixo : cima; p.invertida = p.sy < 0; });
    return { P, hist, pilha: pil };
  }
  const ESQUEMAS = { 4: { cols: 2, rows: 1, dobras: [{ eixo: 'v', linha: 1 }] }, 8: { cols: 2, rows: 2, dobras: [{ eixo: 'h', linha: 1 }, { eixo: 'v', linha: 1 }] }, 16: { cols: 4, rows: 2, dobras: [{ eixo: 'v', linha: 2 }, { eixo: 'h', linha: 1 }, { eixo: 'v', linha: 3 }] } };
  function imposicao(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desenharImposicao(g, W, H, t, dt, s), { aoArrastar: (x, y, s) => { if (s.reguaArr) { s.dobra = cl((x - s.rx0) / s.rw, 0, 1) * s.esq.dobras.length; s.auto = false; } }, aoClicar: (x, y, s) => { if (y > s.H - 40) { s.dobra = cl((x - s.rx0) / s.rw, 0, 1) * s.esq.dobras.length; s.auto = false; } } });
    st.paginas = 16; st.dobra = 0; st.auto = false; st.refile = false; st.marcas = false;
    const montar = () => { st.esq = ESQUEMAS[st.paginas]; st.sim = simular(st.esq.cols, st.esq.rows, st.esq.dobras); st.dobra = Math.min(st.dobra, st.esq.dobras.length); };
    montar();
    st.cv.addEventListener('pointerdown', (e) => { const r = st.cv.getBoundingClientRect(); st.reguaArr = (e.clientY - r.top) > st.H - 44; });
    st.cv.addEventListener('pointerup', () => { st.reguaArr = false; });
    E3().controles(api, [['select', 'Caderno', [['4', '4 páginas (1 dobra)'], ['8', '8 páginas (2 dobras)'], ['16', '16 páginas (3 dobras)']], '16', (v) => { st.paginas = +v; st.dobra = 0; montar(); }], ['botao', '▶ Dobrar', () => { st.dobra = 0; st.auto = true; }], ['botao', '⏮', () => { st.dobra = 0; st.auto = false; }], ['check', '✂️ refile (abrir as páginas)', false, (v) => { st.refile = v; }], ['check', 'marcas de colação', false, (v) => { st.marcas = v; }]]);
    api.texto('A folha grande sai da impressora com as páginas em posições "embaralhadas" — algumas de cabeça para baixo. <b>Não é tabela:</b> o desenho simula as dobras (cada metade gira em torno do vinco, vai por cima e vira de lado) e numera a pilha final de cima para baixo; o resultado diz onde imprimir cada página. Arraste a régua de baixo para dobrar. As cabeças das páginas de cima ficam "cabeça com cabeça" com as de baixo. Depois de dobrado, o refile abre as dobras da cabeça e da frente e as páginas ficam 1, 2, 3…', 'A folha grande sai com as páginas em posições embaralhadas. Dobre e veja cada página cair no lugar.');
    return st;
  }
  function desenharImposicao(g, W, H, t, dt, st) {
    const D = E3().D; st.W = W; st.H = H; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const E = st.esq, nD = E.dobras.length; if (st.auto) { st.dobra = Math.min(nD, st.dobra + dt * 0.45); if (st.dobra >= nD) st.auto = false; }
    const passo = Math.min(nD - 1, Math.floor(st.dobra)), p = st.dobra >= nD ? 1 : suave(st.dobra - passo), feito = st.dobra >= nD;
    /* escala: a folha aberta (cols × rows painéis) cabe à esquerda; à direita, o verso */
    const pw = Math.min((W * 0.44) / E.cols, (H * 0.36) / (E.rows * 1.42)), ph = pw * 1.42;
    const ox = [W * 0.06, W * 0.53], oy = 40;
    /* 1) a folha impressa (frente e verso) com os números saídos da simulação */
    [0, 1].forEach((lado) => {
      D.rot(g, lado ? 'VERSO da folha (virada pela lateral)' : 'FRENTE da folha', ox[lado] + E.cols * pw / 2, oy - 14, { tam: 12, peso: 'bold', cor: '#e2e8f0' });
      st.sim.P.forEach((q) => {
        const c = lado ? E.cols - 1 - q.c : q.c, x = ox[lado] + c * pw, y = oy + q.r * ph, num = lado ? q.verso : q.frente;
        g.fillStyle = '#f5f1e6'; g.fillRect(x + 1, y + 1, pw - 2, ph - 2); g.strokeStyle = '#94a3b8'; g.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
        g.save(); g.translate(x + pw / 2, y + ph / 2); if (q.invertida) g.rotate(PI);
        g.fillStyle = 'rgba(30,30,30,.25)'; for (let i = 0; i < 6; i++) g.fillRect(-pw * 0.32, -ph * 0.28 + i * ph * 0.08, pw * 0.64, 3);
        D.rot(g, String(num), 0, ph * 0.28, { tam: Math.round(pw * 0.32), peso: 'bold', cor: num === 1 ? '#b91c1c' : '#1f2937', fonte: 'Georgia, serif' }); D.rot(g, '▲ cabeça', 0, -ph * 0.4, { tam: 9, cor: '#64748b' });
        g.restore();
      });
      /* vincos (numerados na ordem das dobras) */
      E.dobras.forEach((d, i) => { g.strokeStyle = i <= passo && (st.dobra > i) ? '#f43f5e' : '#64748b'; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.beginPath(); if (d.eixo === 'v') { const xx = ox[lado] + (lado ? E.cols - d.linha : d.linha) * pw; g.moveTo(xx, oy - 4); g.lineTo(xx, oy + E.rows * ph + 4); } else { const yy = oy + d.linha * ph; g.moveTo(ox[lado] - 4, yy); g.lineTo(ox[lado] + E.cols * pw + 4, yy); } g.stroke(); g.setLineDash([]); if (!lado) { const lx = d.eixo === 'v' ? ox[0] + d.linha * pw : ox[0] - 14, ly = d.eixo === 'v' ? oy + E.rows * ph + 14 : oy + d.linha * ph; D.rot(g, (i + 1) + 'ª', lx, ly, { tam: 10, cor: '#fda4af', fundo: 'rgba(2,6,23,.8)' }); } });
    });
    /* 2) a dobra animada (vista de cima, perspectiva simples): estado antes da dobra "passo", a metade que gira em torno do vinco */
    const ax = W * 0.5, ay = oy + E.rows * ph + 46, apw = Math.min(W * 0.5 / E.cols, (H - ay - 64) / (E.rows * 1.42)), aph = apw * 1.42;
    const ant = st.sim.hist[passo], d = E.dobras[passo];
    const ordem = ant.map((q, i) => ({ q, i, mexe: d.eixo === 'v' ? q.x < d.linha : q.y < d.linha }));
    const desenharPainel = (q, i, cosA, mx, my) => {
      const P0 = st.sim.P[i], faceAgora = q.face * (cosA < 0 ? -1 : 1), num = faceAgora > 0 ? P0.frente : P0.verso;
      const cx = ax - E.cols * apw / 2 + mx * apw, cy = ay + my * aph, w = Math.abs(apw * (d.eixo === 'v' ? cosA : 1)), h = Math.abs(aph * (d.eixo === 'h' ? cosA : 1));
      g.fillStyle = faceAgora > 0 ? '#f5f1e6' : '#e7dfcc'; g.fillRect(cx - w / 2, cy - h / 2, w, h); g.strokeStyle = '#64748b'; g.strokeRect(cx - w / 2, cy - h / 2, w, h);
      if (w > 14 && h > 14) { g.save(); g.translate(cx, cy); const inv = (q.sy * (d.eixo === 'h' && cosA < 0 ? -1 : 1)) < 0; if (inv) g.rotate(PI); D.rot(g, String(num), 0, 0, { tam: Math.max(9, Math.round(Math.min(w, h) * 0.32)), peso: 'bold', cor: '#1f2937', fonte: 'Georgia, serif' }); g.restore(); }
    };
    if (!feito) {
      ordem.filter((o) => !o.mexe).forEach((o) => desenharPainel(o.q, o.i, 1, o.q.x, o.q.y));
      const ang = PI * p, cosA = Math.cos(ang);
      ordem.filter((o) => o.mexe).sort((a, b) => (cosA > 0 ? 1 : -1) * 0).forEach((o) => { const mx = d.eixo === 'v' ? d.linha + (o.q.x - d.linha) * cosA : o.q.x, my = d.eixo === 'h' ? d.linha + (o.q.y - d.linha) * cosA : o.q.y; desenharPainel(o.q, o.i, cosA, mx, my); });
      D.rot(g, (passo + 1) + 'ª dobra: ' + (d.eixo === 'v' ? 'vinco vertical — a metade da esquerda vem por cima' : 'vinco horizontal — a metade de cima desce por cima'), ax, ay - 16, { tam: 12, cor: '#fda4af' });
    } else {
      /* caderno pronto: as folhas em leque (lombada à esquerda) e, com refile, as páginas abertas em ordem */
      const pil = st.sim.pilha, n = pil.length, bw = apw * 1.2, bh = aph * 1.2, bx = ax - bw / 2, by = ay + 4;
      for (let i = n - 1; i >= 0; i--) { const off = i * 4; g.fillStyle = i % 2 ? '#efe7d4' : '#f7f1e3'; g.fillRect(bx + off, by + off, bw, bh); g.strokeStyle = '#94a3b8'; g.strokeRect(bx + off, by + off, bw, bh); }
      D.rot(g, '1', bx + bw / 2, by + bh / 2, { tam: 22, peso: 'bold', cor: '#b91c1c', fonte: 'Georgia, serif' });
      g.fillStyle = '#f43f5e'; g.fillRect(bx - 3, by, 3, bh); D.rot(g, 'lombada (o último vinco) ▶', bx - 8, by + bh / 2, { tam: 10.5, cor: '#fda4af', al: 'right' });
      D.rot(g, n + ' folhas na pilha = ' + (n * 2) + ' páginas', bx + bw + n * 4 + 10, by + 10, { tam: 10.5, cor: '#cbd5e1', al: 'left' });
      if (st.refile) {
        /* refile: as dobras da cabeça e da frente são cortadas; abrindo o caderno, as páginas aparecem em pares (esquerda par, direita ímpar) */
        const ns = n + 1, sw = 34, sh = 24, gap = 6, x0 = ax - (ns * (sw + gap)) / 2, y0 = by + bh + n * 4 + 22;
        for (let k = 0; k < ns; k++) { const xe = x0 + k * (sw + gap), esq = 2 * k, dir = 2 * k + 1;
          [[esq, 0], [dir, sw / 2]].forEach(([pg, dx]) => { if (pg < 1 || pg > n * 2) return; g.fillStyle = '#f5f1e6'; g.fillRect(xe + dx, y0, sw / 2 - 1, sh); D.rot(g, String(pg), xe + dx + sw / 4, y0 + sh / 2, { tam: 10, peso: 'bold', cor: pg === 1 ? '#b91c1c' : '#1f2937' }); });
          g.fillStyle = '#f43f5e'; if (k > 0 && k < ns - 1) g.fillRect(xe + sw / 2 - 1, y0, 1, sh); }
        D.rot(g, '✂️ refiladas e abertas: as páginas seguem 1, 2-3, 4-5 … em ordem', ax, y0 + sh + 12, { tam: 11.5, cor: '#86efac', peso: 'bold' });
      }
      if (st.marcas) { const mx0 = W * 0.06, my0 = by; for (let k = 0; k < 5; k++) { g.fillStyle = '#e5e7eb'; g.fillRect(mx0 + k * 10, my0, 9, bh); g.fillStyle = '#111827'; g.fillRect(mx0 + k * 10 + 2, my0 + 6 + k * (bh - 20) / 5, 5, 10); } D.rot(g, 'marcas de colação: 5 cadernos na ordem → a escada desce', mx0, my0 + bh + 12, { tam: 10, cor: '#cbd5e1', al: 'left' }); }
    }
    /* régua das dobras */
    st.rx0 = 40; st.rw = W - 80; const ry = H - 22;
    g.strokeStyle = '#475569'; g.lineWidth = 4; g.beginPath(); g.moveTo(st.rx0, ry); g.lineTo(st.rx0 + st.rw, ry); g.stroke();
    for (let i = 0; i <= nD; i++) { const x = st.rx0 + st.rw * i / nD; g.fillStyle = '#94a3b8'; g.fillRect(x - 1, ry - 7, 2, 14); D.rot(g, i ? i + 'ª' : 'aberta', x, ry - 14, { tam: 10, cor: '#94a3b8' }); }
    const kx = st.rx0 + st.rw * st.dobra / nD; g.fillStyle = '#facc15'; g.beginPath(); g.arc(kx, ry, 8, 0, 2 * PI); g.fill();
  }

  /* ═════════ 5. ENCADERNAÇÃO (corte da lombada) ═════════ */
  const CAMADAS = [
    ['cadernos', 'Cadernos dobrados', 'Cada caderno são folhas dobradas umas dentro das outras; a dobra fica na lombada.'],
    ['costura', 'Costura', 'A linha passa pela dobra de cada caderno e prende o caderno vizinho (costura Smyth).'],
    ['cola', 'Cola flexível', 'Cola na lombada (PVA ou hot-melt flexível): une os cadernos sem travar a abertura.'],
    ['arredondar', 'Arredondamento e encaixe', 'A lombada é arredondada e as bordas abertas em "orelhas" (encaixe), onde a capa vai dobrar.'],
    ['gaze', 'Gaze (tarlatana)', 'Tecido ralo colado na lombada, passando 3 cm para cada lado: é ele que segura o miolo na capa.'],
    ['kraft', 'Papel kraft e cabeceado', 'Papel de reforço e o cabeceado (o friso colorido na cabeça e no pé).'],
    ['fita', 'Fita marcadora', 'Fita de cetim colada no alto da lombada.'],
    ['capa', 'Capa (papelão + revestimento)', 'Duas tábuas de papelão e a alma da lombada, revestidas de papel, tecido ou couro, viradas para dentro.'],
    ['casamento', 'Casamento', 'As guardas recebem cola e o miolo entra na capa; a gaze fica presa entre a guarda e o papelão.'],
    ['vinco', 'Vinco', 'A prensa marca o vinco (a canaleta ao lado da lombada) — a capa abre ali, sem forçar o miolo.'],
  ];
  function encadernacao(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desenharEnc(g, W, H, t, dt, s));
    st.etapa = 1; st.auto = false; st.cas = 0;
    const r = E3().controles(api, [['range', 'Etapa', 1, CAMADAS.length, 1, 1, (v) => { st.etapa = v; mostrar(); }, (v) => CAMADAS[v - 1][1]], ['botao', '▶ Montar', () => { st.etapa = 1; st.auto = true; st.t0 = st.t; mostrar(); }]]);
    const mostrar = () => { const c = CAMADAS[st.etapa - 1]; api.texto('<b>' + st.etapa + '. ' + c[1] + '</b> — ' + c[2], api.voz() ? c[1] + '. ' + c[2] : null); };
    st.aoAvancar = () => { if (r[0] && r[0]._set) r[0]._set(st.etapa); mostrar(); };
    mostrar(); return st;
  }
  function desenharEnc(g, W, H, t, dt, st) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    if (st.auto && st.t - (st.t0 || 0) > 3.2) { st.t0 = st.t; if (st.etapa < CAMADAS.length) { st.etapa++; st.aoAvancar && st.aoAvancar(); } else st.auto = false; }
    const tem = (id) => CAMADAS.findIndex((c) => c[0] === id) < st.etapa;
    /* vista da CABEÇA do livro (corte transversal): lombada à esquerda */
    const cx = W * 0.42, cy = H * 0.5, bw = W * 0.5, bh = H * 0.5, rd = tem('arredondar') ? bh * 0.12 : 0;
    const cas = tem('casamento') ? 1 : 0; st.cas += (cas - st.cas) * 0.05;
    const dxMiolo = (1 - st.cas) * (tem('capa') ? W * 0.12 : 0);
    /* capa */
    if (tem('capa')) { g.fillStyle = '#1f3a5f'; const e = 10; g.fillRect(cx - bw / 2 - 18, cy - bh / 2 - e - 6, bw + 26, e); g.fillRect(cx - bw / 2 - 18, cy + bh / 2 + 6, bw + 26, e); g.beginPath(); g.ellipse(cx - bw / 2 - 18, cy, 22 + rd * 0.5, bh / 2 + e + 6, 0, PI / 2, PI * 1.5); g.lineWidth = e; g.strokeStyle = '#1f3a5f'; g.stroke(); g.fillStyle = '#c8b28a'; g.fillRect(cx - bw / 2 - 12, cy - bh / 2 - 9, bw + 18, 3); g.fillRect(cx - bw / 2 - 12, cy + bh / 2 + 6, bw + 18, 3); D.rot(g, 'papelão + revestimento', cx + bw / 2 - 40, cy - bh / 2 - 26, { tam: 11, cor: '#93c5fd' }); }
    if (tem('vinco')) { g.fillStyle = '#0b1220'; [-1, 1].forEach((s) => { g.beginPath(); g.arc(cx - bw / 2 + 6, cy + s * (bh / 2 + 11), 5, 0, 2 * PI); g.fill(); }); D.rot(g, 'vinco', cx - bw / 2 + 6, cy + bh / 2 + 30, { tam: 11, cor: '#fca5a5' }); }
    g.save(); g.translate(dxMiolo, 0);
    /* cadernos: grupos de folhas dobradas aninhadas (em U deitado), a dobra para a esquerda */
    const nC = 5, ch = bh / nC;
    for (let i = 0; i < nC; i++) { const y0 = cy - bh / 2 + i * ch, curva = rd * Math.cos(((i + 0.5) / nC - 0.5) * PI); for (let k = 0; k < 4; k++) { const ins = k * ch * 0.1; g.strokeStyle = k % 2 ? '#e7dfcc' : '#f5f1e6'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + bw / 2, y0 + 3 + ins); g.lineTo(cx - bw / 2 + 10 - curva + ins, y0 + 3 + ins); g.quadraticCurveTo(cx - bw / 2 - curva + ins, y0 + ch / 2, cx - bw / 2 + 10 - curva + ins, y0 + ch - 3 - ins); g.lineTo(cx + bw / 2, y0 + ch - 3 - ins); g.stroke(); }
      if (tem('costura')) { g.strokeStyle = '#ef4444'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - bw / 2 + 8 - curva + ch * 0.3, y0 + ch / 2); g.lineTo(cx - bw / 2 - 2 - curva, y0 + ch / 2); g.lineTo(cx - bw / 2 - 2 - curva, y0 + ch * 1.5 > cy + bh / 2 ? y0 + ch / 2 : y0 + ch * 1.5); g.stroke(); } }
    D.rot(g, 'cadernos', cx + bw / 2 - 30, cy, { tam: 11, cor: '#e2e8f0' });
    const xl = cx - bw / 2 - rd - 6;
    if (tem('cola')) { g.strokeStyle = '#fde68a'; g.lineWidth = 4; g.beginPath(); g.moveTo(xl + rd * 0.5, cy - bh / 2); g.quadraticCurveTo(xl - rd * 0.6, cy, xl + rd * 0.5, cy + bh / 2); g.stroke(); D.rot(g, 'cola', xl - 26, cy - 10, { tam: 11, cor: '#fde68a' }); }
    if (tem('gaze')) { g.strokeStyle = '#d6d3d1'; g.setLineDash([3, 2]); g.lineWidth = 2; g.beginPath(); g.moveTo(xl + 60, cy - bh / 2 - 3); g.lineTo(xl + rd * 0.5, cy - bh / 2 - 3); g.quadraticCurveTo(xl - rd * 0.8 - 6, cy, xl + rd * 0.5, cy + bh / 2 + 3); g.lineTo(xl + 60, cy + bh / 2 + 3); g.stroke(); g.setLineDash([]); D.rot(g, 'gaze', xl - 26, cy + 12, { tam: 11, cor: '#e7e5e4' }); }
    if (tem('kraft')) { g.strokeStyle = '#a16207'; g.lineWidth = 3; g.beginPath(); g.moveTo(xl + rd * 0.3, cy - bh / 2 + 2); g.quadraticCurveTo(xl - rd * 0.9 - 9, cy, xl + rd * 0.3, cy + bh / 2 - 2); g.stroke(); [-1, 1].forEach((s) => { g.fillStyle = s < 0 ? '#dc2626' : '#f8fafc'; g.fillRect(xl - 4, cy + s * bh / 2 - 4, 10, 8); }); D.rot(g, 'cabeceado', xl - 6, cy - bh / 2 - 14, { tam: 10, cor: '#fca5a5' }); }
    if (tem('fita')) { g.strokeStyle = '#8b1d2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(xl + 4, cy - 4); g.bezierCurveTo(cx, cy - 10, cx + bw * 0.3, cy + 10, cx + bw / 2 + 30, cy + 14 + Math.sin(t * 2) * 4); g.stroke(); D.rot(g, 'fita marcadora', cx + bw / 2 + 30, cy + 30, { tam: 10.5, cor: '#fca5a5' }); }
    g.restore();
    const c = CAMADAS[st.etapa - 1]; D.rot(g, st.etapa + '/' + CAMADAS.length + ' — ' + c[1], W / 2, 20, { tam: 14, peso: 'bold', cor: '#fde68a' });
    D.rot(g, 'corte visto pela cabeça do livro · lombada à esquerda', W / 2, H - 14, { tam: 11, cor: '#64748b' });
  }

  /* ═════════ 6/7. 3D (os modelos do cenário) ═════════ */
  async function fabricas3D(api, opc) {
    const L = L3(), sel = (opc && opc.fab) || 'fabrica-papel:linha', [tipo, modelo] = sel.split(':');
    const nomes = tipo === 'fabrica-papel' ? L.NOMES_PAPEL : L.NOMES_LIVRO, textos = tipo === 'fabrica-papel' ? L.TEXTOS_PAPEL : L.TEXTOS_LIVRO;
    E3().controles(api, [['select', 'Modelo', [['fabrica-papel:linha', 'Fábrica de papel e celulose (linha)'], ['fabrica-papel:artesanal', 'Papel artesanal (oficina)'], ['fabrica-livros:linha', 'Fábrica de livros (linha)'], ['fabrica-livros:gutenberg', 'Oficina de Gutenberg']], sel, (v) => { api.limpar(); fabricas3D(api, { fab: v }); }]]);
    api.texto('O mesmo modelo do catálogo (o que vai para o cenário), funcionando. Arraste para girar, botão direito (ou do meio) para mover, roda para aproximar; 🔍 aproxima cada máquina com a explicação.');
    const st = await E3().cena3D(api, { tipo, modelo, nomes, textos, hora: 11, afastar: modelo === 'linha' ? 0.75 : 1.2 });
    E3().controles3D(api, st, {});
    return st;
  }
  async function livro3D(api, opc) {
    const L = L3(); let modelo = (opc && opc.modelo) || 'capa_dura';
    const st = await E3().cena3D(api, { tipo: 'livro', modelo, campos: { livroPag: 20, roloPos: 0.2 }, nomes: { capa: 'Capa', folhas: 'Folhas (as pilhas)', fita: 'Fita marcadora', fecho: 'Fecho', papiro: 'Papiro', rolo: 'Rolo', umbigo: 'Umbigo (bastão)' }, textos: { folhas: 'O volume das pilhas é o número de folhas de cada lado × a espessura da folha (~0,1 mm no papel de 90 g/m²). Ao folhear, uma pilha cresce e a outra diminui.', papiro: 'Rolo de papiro: lê-se desenrolando de um lado e enrolando do outro, como os rolos do cinematógrafo.' }, hora: 11, afastar: 1.05,
      aoMontar: (s) => { const rt = L.RTS.get(s.obj.id); if (rt) rt.estudo320 = true; s.rt = rt; },
      porQuadro: (dt, E, raiz, s) => { if (s.rt) s.rt.tick(dt || 0.016); } });
    const virar = (d) => { if (st.rt) st.rt.virar(d); };
    E3().controles(api, [['select', 'Livro', [['capa_dura', 'Capa dura'], ['brochura', 'Brochura'], ['pergaminho', 'Códice de pergaminho'], ['papiro', 'Rolo de papiro']], modelo, (v) => { modelo = v; st.orb.alvo = null; st.montar({}, v); }], ['botao', '◀ voltar', () => virar(-1)], ['botao', 'virar ▶', () => virar(1)], ['botao', '⏩ 20 folhas', () => { if (st.rt && st.rt.irPara) st.rt.irPara((st.rt.k || 0) + (st.rt instanceof L.RoloRT ? 0.2 : 20)); }], ['botao', '⏪ início', () => { if (st.rt && st.rt.irPara) st.rt.irPara(0); }]]);
    E3().controles3D(api, st, { raioX: false });
    api.texto('O livro do cenário: as duas pilhas de folhas com o volume de verdade e a curva do papel na lombada. <b>Virar</b>: a folha gira em torno da lombada com a ponta atrasada (a curva) e o canto do pé adiantado; ao pousar, a pilha da esquerda cresce e a da direita diminui. No rolo de papiro, um rolo engrossa enquanto o outro afina.');
    return st;
  }

  /* ═════════ 8. ROTEIRO ═════════ */
  async function roteiro(api) {
    const passos = [['tronco', 'Do tronco à folha: acompanhe a lupa pela máquina.'], ['fibras', 'A química: o cozimento tira a lignina, a cola natural da madeira.'], ['imposicao', 'A folha impressa e dobrada vira um caderno.'], ['encadernacao', 'Os cadernos viram livro.'], ['livro3d', 'E o livro pronto, folheando.']];
    let i = 0; const el = api.el;   /* [375ª I] roteiro que pausa e continua (js/roteiro-pausavel-375.js) */
    const fim = () => { api._emRoteiro = false; barra.tirar(); }, barra = Roteiro375.barraEm(el, api, fim);
    const prox = () => { if (!api.vivo || i >= passos.length) { fim(); return; } const [aba, fala] = passos[i++]; el.querySelector('[data-voz]').checked = true; api.trocar(aba); setTimeout(() => { E3().falar(fala); const s = api._st; if (s) { if (aba === 'tronco') { s.lupa = 0.02; s.auto = true; } if (aba === 'fibras') { s.min = 0; s.H = 0; s.curva = []; s.cozinhando = true; } if (aba === 'imposicao') { s.dobra = 0; s.auto = true; } if (aba === 'encadernacao') { s.etapa = 1; s.auto = true; s.t0 = s.t; } } }, 200); barra.dizer(i, passos.length, fala); Roteiro375.agendar(api, prox, aba === 'tronco' ? 32000 : aba === 'encadernacao' ? 34000 : 14000); };
    prox();
  }

  /* ═════════ janela ═════════ */
  let J = null;
  function abrir(opc) {
    const o = opc || {}; if (J && J.vivo) J.fechar();
    J = E3().janela({ titulo: '🔬 Do tronco à folha, da folha ao livro — modo estudo', voz: !!o.voz, aba: o.aba || 'tronco',
      abas: [{ id: 'tronco', rotulo: '🌲 Do tronco à folha' }, { id: 'fibras', rotulo: '🧪 Fibras e química' }, { id: 'historia', rotulo: '📜 História' }, { id: 'imposicao', rotulo: '📐 Imposição e caderno' }, { id: 'encadernacao', rotulo: '🧵 Encadernação' }, { id: 'fabricas', rotulo: '🏭 Fábricas em 3D' }, { id: 'livro3d', rotulo: '📖 Livro em 3D' }, { id: 'roteiro', rotulo: '▶ Roteiro guiado' }],
      aoTrocar: (id, api) => {
        /* [375ª I] o roteiro troca de aba sozinho; quem para ou encerra é a barra dele (⏸ ■) */
        const f = { tronco, fibras, historia, imposicao, encadernacao }[id];
        if (f) { api._st = f(api); return; }
        if (id === 'fabricas') { fabricas3D(api, o).then((s) => { api._st = s; }); return; }
        if (id === 'livro3d') { livro3D(api, o).then((s) => { api._st = s; }); return; }
        if (id === 'roteiro') { api._emRoteiro = true; roteiro(api); }
      } });
    return J;
  }
  /* documentação: itens do modo estudo de cada tipo */
  function docs() {
    const D = window.ObjDocsDados && window.ObjDocsDados.D; if (!D) return false;
    const DOCS = {
      livro: { r: 'Livro: capa dura, brochura, códice de pergaminho (tábuas e fechos) e rolo de papiro. Aberto, as duas pilhas de folhas têm o volume de verdade e o papel curva na lombada; folheável no 3D.', u: 'No 3D: E mirando a página da direita vira para a frente, a da esquerda volta; fechado: E abre. Painel: ◀ ▶, abrir/fechar e o texto do livro (paginado sozinho).', m: 'Folha de papel off-white 90 g/m² ≈ 0,11 mm (uma folha = 2 páginas); capa dura: papelão de 2–3 mm revestido; códice medieval: tábuas de madeira forradas de couro, cadernos de pergaminho costurados em nervos. Papiro: folhas de ~30 × 40 cm coladas em rolos de 3 a 10 m.', fontes: ['Wikipédia — História do papel: https://en.wikipedia.org/wiki/History_of_paper', 'PrintNinja — Casebound hardcover bookbinding: https://printninja.com/casebound-hardcover-bookbinding/'] },
      'fabrica-papel': { r: 'Fábrica de papel e celulose: linha contínua (picador, digestor kraft, branqueamento, caixa de entrada, mesa plana, prensas, secaria, calandra e enroladeira) e oficina de papel artesanal.', u: 'As máquinas funcionam sozinhas no 3D. O modo estudo mostra a linha em corte com a lupa das fibras e o cozimento kraft com o fator H.', m: 'Kraft: 150–170 °C, licor branco (NaOH + Na₂S), 1–3 h. Caixa de entrada ~0,2–1 % de fibra; após a tela ~20 % de sólidos; após as prensas ~40–50 %; após a secaria ~90–95 %. Máquinas modernas passam de 1 500 m/min.', fontes: ['UBC Fibre Lab — Papermaking introduction: https://www.fibrelab.ubc.ca/files/2013/01/Topic-11-Papermaking-Introduction-text.pdf', 'Britannica — Papermaking: https://www.britannica.com/technology/papermaking', 'Yokogawa — Kraft pulping: https://www.yokogawa.com/ca/library/resources/application-notes/kraft-pulping/'] },
      'fabrica-livros': { r: 'Fábrica de livros: rotativa offset, dobradeira, alceadeira, costura Smyth, trilateral, lombada (cola, gaze e fita), casamento e prensa; e a oficina de Gutenberg (prensa de parafuso e tipos móveis).', u: 'A linha funciona sozinha no 3D. O modo estudo dobra a folha de 16 páginas (imposição) e monta a lombada camada por camada.', m: 'Caderno de 16 páginas = folha com 8 páginas de cada lado, dobrada 3 vezes; marcas de colação na lombada conferem a ordem dos cadernos; refile de 3 lados (cabeça, pé e frente).', fontes: ['PrintNinja — Casebound hardcover bookbinding: https://printninja.com/casebound-hardcover-bookbinding/', 'Talas — Guide to bookbinding: https://blog.talasonline.com/post/a-comprehensive-guide-to-bookbinding-from-sewing-signatures-to-casing-in'] },
    };
    Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; });
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    const itens = [
      { rotulo: '🌲 Do tronco à folha', abrir: () => abrir({ aba: 'tronco' }) },
      { rotulo: '🧪 Fibras e química (kraft)', abrir: () => abrir({ aba: 'fibras' }) },
      { rotulo: '📐 Imposição e caderno', abrir: () => abrir({ aba: 'imposicao' }) },
      { rotulo: '🧵 Encadernação', abrir: () => abrir({ aba: 'encadernacao' }) },
      { rotulo: '📜 História do papel e do livro', abrir: () => abrir({ aba: 'historia' }) },
      { rotulo: '🧊 Em 3D (o modelo do cenário)', abrir: () => abrir({ aba: 'livro3d' }) },
      { rotulo: '▶ Roteiro guiado', roteiro: true, titulo: 'Do tronco à folha, da folha ao livro', abrir: (o2) => abrir({ aba: 'roteiro', voz: !!(o2 && o2.voz) }) },
    ];
    window.ObjDocsEstudos.livro = itens;
    window.ObjDocsEstudos['fabrica-papel'] = [itens[0], itens[1], itens[4], { rotulo: '🏭 Fábricas em 3D', abrir: () => abrir({ aba: 'fabricas', fab: 'fabrica-papel:linha' }) }, itens[6]];
    window.ObjDocsEstudos['fabrica-livros'] = [itens[2], itens[3], itens[4], { rotulo: '🏭 Fábricas em 3D', abrir: () => abrir({ aba: 'fabricas', fab: 'fabrica-livros:linha' }) }, itens[6]];
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }
  window.EstudoPapelLivro320 = { abrir, simular, ESQUEMAS, ETAPAS, MARCOS };
})();
