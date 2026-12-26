/* js/objetos/estudo-362i.js — [362ª, lote I] MODOS ESTUDO DO AR CENTRAL E DA LUMINÁRIA PÉTALA (window.Estudo362I)
 *
 * Pedido (verbatim, trecho): "Faça o modo estudo semelhante ao que foi feito para o objeto televisão de tubo. No modo estudo deve ter explicações
 * do fluxo de ar, densidade do ar quente e frio e sua sistemática de movimento, ilustrações 2D e 3D. Algumas partes devem ser interativas."
 * Usa a janela de estudo comum (js/objetos/estudo-lab-357.js) e o palco 3D leve (js/objetos/mini3d-estudo.js).
 *  Ar central: 🔁 Ciclo (clique nas peças), 🌡️ Ar quente × frio (densidade, empuxo, partículas), 🏠 Sala em 3D (fluxo), 📐 Dutos (vazão ×
 *  velocidade × seção), 🔧 Montagem em 3D (etapas), 📜 História (problemas e soluções).
 *  Luminária: 📜 História da iluminação, ⚡ Lâmpada de descarga (partida, aquecimento, espectro), 🔦 Óptica do refletor (raios clicáveis).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), f1 = (v, n) => String((Math.round(v * Math.pow(10, n || 0)) / Math.pow(10, n || 0))).replace('.', ',');
  const rho = (tC) => 101325 / (287.05 * (tC + 273.15));
  let M3 = null; const sem3D = () => { if (M3) { try { M3.destruir(); } catch (e) { /* ignora */ } M3 = null; } };
  const palco = () => document.querySelector('.eL357 .palco');
  function cliqueNoCanvas(st) {   /* liga uma vez o clique do palco 2D às "áreas clicáveis" que o desenho da aba guarda em st._hits */
    const cv = document.querySelector('.eL357 .palco canvas'); if (!cv || cv._c362i) return; cv._c362i = true; cv.style.cursor = 'pointer';
    cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const h = (st._hits || []).find((a) => x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]); if (h) { st.sel = h[4]; if (st._retexto) st._retexto(); } });
  }
  const texto = (g, t, x, y, cor, tam, al) => { g.fillStyle = cor || '#e2e8f0'; g.font = (tam || 12) + 'px system-ui,sans-serif'; g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.textAlign = 'left'; };
  const seta = (g, x0, y0, x1, y1, cor, lw) => { g.strokeStyle = g.fillStyle = cor; g.lineWidth = lw || 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0), s = 6 + (lw || 2); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - s * Math.cos(a - 0.4), y1 - s * Math.sin(a - 0.4)); g.lineTo(x1 - s * Math.cos(a + 0.4), y1 - s * Math.sin(a + 0.4)); g.closePath(); g.fill(); };
  const corT = (t) => { const u = cl((t - 10) / 30, 0, 1); return 'rgb(' + Math.round(60 + 195 * u) + ',' + Math.round(150 - 40 * Math.abs(u - 0.5) * 2) + ',' + Math.round(255 - 205 * u) + ')'; };
  /* o Estudo abre num "palco": o desenho recebe a referência para reescrever o texto quando uma peça é clicada */
  function abrirLab(def, aba) { if (!window.EstudoLab357) return null; const S = EstudoLab357.abrir(def, { aba }); if (S && S.st) S.st._retexto = () => { const t = document.querySelector('.eL357 .txt'); const a = def.abas.find((x) => x.k === S.aba.k); if (t && a) t.innerHTML = a.texto(S.st); }; return S; }

  /* ══════════════════════════ AR CENTRAL ══════════════════════════ */
  const REFRIG = { r12: ['R-12 (CFC, “Freon”)', 'ODP 1 · GWP 10 900 · proibido (destrói o ozônio)'], r22: ['R-22 (HCFC)', 'ODP 0,055 · GWP 1 810 · em eliminação (Protocolo de Montreal)'], r410a: ['R-410A (HFC)', 'ODP 0 · GWP 2 088 · alta pressão; em redução (Emenda de Kigali)'], r32: ['R-32 (HFC puro)', 'ODP 0 · GWP 675 · levemente inflamável (A2L)'], r290: ['R-290 (propano)', 'ODP 0 · GWP 3 · inflamável (A3): pouca carga, cuidados na instalação'], r717: ['R-717 (amônia)', 'ODP 0 · GWP 0 · tóxica: só em grandes centrais industriais, salas isoladas'] };
  const PECAS_CICLO = {
    comp: ['Compressor', 'Aspira o <b>vapor frio de baixa pressão</b> que sai do evaporador e o comprime. Comprimido, o gás esquenta muito (60–90 °C) — é o “coração” do sistema e o que mais gasta energia. Nos modernos, o motor <b>inverter</b> muda a rotação conforme a carga em vez de liga-desliga.'],
    cond: ['Condensador (lado de fora)', 'Serpentina de cobre com aletas de alumínio e um ventilador. O gás quente cede calor ao ar externo (que está mais frio que ele) e <b>condensa</b>: vira líquido ainda em alta pressão. Por isso a condensadora sopra ar quente — o calor da sala está saindo ali.'],
    valv: ['Válvula de expansão / capilar', 'Um estrangulamento: o líquido passa por um furo fino e a pressão cai de repente. Parte dele vira vapor na hora e a mistura fica <b>gelada</b> (bem abaixo da temperatura da sala). Nos antigos era um tubo capilar; nos atuais, válvula termostática ou eletrônica (EEV).'],
    evap: ['Evaporador (lado de dentro)', 'Serpentina por onde passa a mistura gelada. O ventilador empurra o ar da sala por ela: o ar cede calor, o refrigerante <b>evapora</b> e o ar sai frio. A umidade do ar condensa nas aletas frias e escorre pela bandeja — por isso o aparelho tem <b>dreno</b>.'],
    vent: ['Ventiladores', 'O de dentro (turbina ou centrífugo, no dutado) move o ar da sala pelos dutos; o de fora move o ar pelo condensador. Sem eles a troca de calor quase para: o ar perto das serpentinas fica parado e “saturado”.'],
  };
  function cicloDesenhar(g, W, H, st) {
    st._hits = []; const x1 = W * 0.16, x2 = W * 0.84, y1 = H * 0.22, y2 = H * 0.8, xv = W * 0.44, xc = W * 0.7, xm = W * 0.52;
    g.fillStyle = 'rgba(56,189,248,.06)'; g.fillRect(0, 0, xm, H); g.fillStyle = 'rgba(251,146,60,.06)'; g.fillRect(xm, 0, W - xm, H);
    g.setLineDash([6, 6]); g.strokeStyle = '#475569'; g.beginPath(); g.moveTo(xm, 10); g.lineTo(xm, H - 10); g.stroke(); g.setLineDash([]);
    texto(g, 'DENTRO (sala) ' + st.tset + ' °C', 12, 16, '#7dd3fc', 12); texto(g, 'FORA ' + st.text + ' °C', W - 12, 16, '#fdba74', 12, 'right');
    const Tc = st.text + 12, Te = st.tset - 14, cop = (Te + 273.15) / (Tc - Te), copR = cop * 0.45;
    const path = [[xc, y2], [x2, y2], [x2, y1], [xv, y1], [x1, y1], [x1, y2], [xc, y2]], tipos = ['quente', 'cond', 'liq', 'mist', 'evap', 'vapor'];
    const corSeg = (k, u) => ({ quente: '#ef4444', cond: u < 0.5 ? '#f97316' : '#fb923c', liq: '#f59e0b', mist: '#93c5fd', evap: u < 0.5 ? '#60a5fa' : '#38bdf8', vapor: '#22d3ee' }[k]);
    for (let i = 0; i < 6; i++) { g.strokeStyle = corSeg(tipos[i], 0.5); g.lineWidth = i === 1 || i === 4 ? 4 : 3; g.beginPath(); g.moveTo(path[i][0], path[i][1]); g.lineTo(path[i + 1][0], path[i + 1][1]); g.stroke(); }
    const L = []; let tot = 0; for (let i = 0; i < 6; i++) { const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); L.push(l); tot += l; }
    const n = 46; for (let j = 0; j < n; j++) { let d = ((st.t * 70 * (st.lig ? 1 : 0) + j * tot / n) % tot + tot) % tot, i = 0; while (d > L[i]) { d -= L[i]; i++; } const u = d / L[i], px = path[i][0] + (path[i + 1][0] - path[i][0]) * u, py = path[i][1] + (path[i + 1][1] - path[i][1]) * u; g.fillStyle = corSeg(tipos[i], u); g.beginPath(); g.arc(px, py, i === 3 ? 3 : 4.5, 0, TAU); g.fill(); }
    const caixa = (k, x, y, w, h, cor, rot) => { const on = st.sel === k; g.fillStyle = on ? 'rgba(250,204,21,.25)' : 'rgba(15,23,42,.9)'; g.strokeStyle = on ? '#facc15' : cor; g.lineWidth = on ? 3 : 2; g.fillRect(x - w / 2, y - h / 2, w, h); g.strokeRect(x - w / 2, y - h / 2, w, h); texto(g, rot, x, y, '#e2e8f0', 11.5, 'center'); st._hits.push([x - w / 2, y - h / 2, x + w / 2, y + h / 2, k]); };
    caixa('cond', x2, (y1 + y2) / 2, 92, H * 0.34, '#f97316', 'condensador'); caixa('evap', x1, (y1 + y2) / 2, 92, H * 0.34, '#38bdf8', 'evaporador'); caixa('comp', xc, y2, 96, 44, '#ef4444', 'compressor'); caixa('valv', xv, y1, 82, 30, '#93c5fd', 'válvula');
    const fa = (st.t * 6) % TAU; [[x1 - 80, (y1 + y2) / 2], [x2 + 80, (y1 + y2) / 2]].forEach(([x, y], i) => { g.strokeStyle = st.sel === 'vent' ? '#facc15' : '#94a3b8'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 22, 0, TAU); g.stroke(); for (let b = 0; b < 3; b++) { const a = fa * (st.lig ? 1 : 0) + b * TAU / 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19); g.stroke(); } st._hits.push([x - 24, y - 24, x + 24, y + 24, 'vent']); });
    if (st.lig) { for (let k = 0; k < 3; k++) { const yy = (y1 + y2) / 2 - 30 + k * 30, o = (st.t * 40) % 30; seta(g, x1 - 50 + 0, yy, x1 - 50 - 20 - o * 0.3, yy, '#7dd3fc', 2); seta(g, x2 + 50, yy, x2 + 70 + o * 0.3, yy, '#fb923c', 2); } }
    texto(g, 'gás quente, alta pressão (~' + Math.round(Tc + 25) + ' °C)', xc + 8, y2 + 34, '#fca5a5', 11); texto(g, 'líquido, alta pressão (~' + Math.round(Tc - 3) + ' °C)', (x2 + xv) / 2, y1 - 22, '#fcd34d', 11, 'center');
    texto(g, 'mistura gelada, baixa pressão (~' + Math.round(Te) + ' °C)', (x1 + xv) / 2, y1 - 22, '#bfdbfe', 11, 'center'); texto(g, 'vapor frio, baixa pressão', (x1 + xc) / 2, y2 + 34, '#a5f3fc', 11, 'center');
    texto(g, 'COP ideal (Carnot) = ' + f1(cop, 1) + ' · real ≈ ' + f1(copR, 1) + ' (cada 1 kW elétrico tira ~' + f1(copR, 1) + ' kW de calor da sala)', W / 2, H - 14, '#e2e8f0', 12, 'center');
    texto(g, 'Clique numa peça para ver o que ela faz', W / 2, 36, '#94a3b8', 11, 'center');
  }
  function cicloTexto(st) {
    const p = PECAS_CICLO[st.sel], r = REFRIG[st.ref] || REFRIG.r410a, Tc = st.text + 12, Te = st.tset - 14;
    return '<h4>Ciclo de compressão de vapor</h4><p>O ar-condicionado não “fabrica frio”: ele <b>bombeia calor</b> de dentro para fora. O refrigerante absorve calor ao <b>evaporar</b> (dentro) e entrega calor ao <b>condensar</b> (fora); o compressor e a válvula mudam a pressão para que essas temperaturas fiquem uma abaixo da sala e a outra acima do ar externo.</p>'
      + (p ? '<h4>🔎 ' + p[0] + '</h4><p>' + p[1] + '</p>' : '<p><i>Clique no compressor, no condensador, na válvula, no evaporador ou num ventilador.</i></p>')
      + '<h4>Números desta simulação</h4><p>Condensação ≈ ' + Math.round(Tc) + ' °C (ar externo + 12 °C) · evaporação ≈ ' + Math.round(Te) + ' °C (ajuste − 14 °C). Quanto maior a diferença, mais trabalho o compressor faz: o COP ideal de Carnot é T<sub>evap</sub> / (T<sub>cond</sub> − T<sub>evap</sub>) em kelvin. Por isso a condensadora deve ficar na sombra e ventilada.</p>'
      + '<h4>Refrigerante: ' + r[0] + '</h4><p>' + r[1] + '. ODP = potencial de destruir o ozônio (R-11 = 1); GWP = potencial de aquecimento global em 100 anos (CO₂ = 1).</p>';
  }
  function densDesenhar(g, W, H, st, dt) {
    const x0 = 30, y0 = 40, w = W - 60, h = H - 90, pos = st.saida; st._p = st._p || [];
    g.strokeStyle = '#64748b'; g.lineWidth = 3; g.strokeRect(x0, y0, w, h); g.fillStyle = '#1e293b'; g.fillRect(x0, y0 + h, w, 8);
    const amb = st.tamb, ins = st.modo === 'frio' ? st.tins : st.tq, src = pos === 'teto' ? [x0 + w * 0.3, y0 + 4] : pos === 'piso' ? [x0 + w * 0.3, y0 + h - 4] : [x0 + 4, y0 + h * 0.25];
    g.fillStyle = '#e2e8f0'; if (pos === 'teto') g.fillRect(src[0] - 30, y0 - 2, 60, 8); else if (pos === 'piso') g.fillRect(src[0] - 30, y0 + h - 6, 60, 8); else g.fillRect(x0 - 3, src[1] - 25, 8, 50);
    const ret = st.ret === 'alto' ? [x0 + w - 8, y0 + 30] : [x0 + w - 8, y0 + h - 30]; g.fillStyle = '#fdba74'; g.fillRect(ret[0] - 2, ret[1] - 20, 8, 40); texto(g, 'retorno', ret[0] - 6, ret[1] - 28, '#fdba74', 11, 'right');
    const P = st._p, N = 220, sc = h / 3;
    while (P.length < N) P.push({ x: x0 + 5 + Math.random() * (w - 10), y: y0 + 5 + Math.random() * (h - 10), vx: 0, vy: 0, T: amb, age: Math.random() * 9 });
    const d = Math.min(dt, 0.05); P.forEach((p) => {
      p.age += d; const ar = 9.81 * (p.T - amb) / (amb + 273.15);   /* empuxo: (ρ_sala − ρ_ar)/ρ ≈ (T_ar − T_sala)/T — para cima (y da tela diminui) se mais quente */
      p.vy -= ar * d * sc * 1.2; p.vx *= 1 - d * 0.6; p.vy *= 1 - d * 0.9; p.x += p.vx * d; p.y += p.vy * d; p.T += (amb - p.T) * d / 4.5;
      const dx = ret[0] - p.x, dy = ret[1] - p.y, dd = Math.hypot(dx, dy) + 1; p.vx += dx / dd * 25 * d; p.vy += dy / dd * 25 * d;
      if (p.x < x0 + 3) { p.x = x0 + 3; p.vx = Math.abs(p.vx) * 0.5; } if (p.x > x0 + w - 3) { p.x = x0 + w - 3; p.vx = -Math.abs(p.vx) * 0.5; } if (p.y < y0 + 3) { p.y = y0 + 3; p.vy = Math.abs(p.vy) * 0.3; } if (p.y > y0 + h - 3) { p.y = y0 + h - 3; p.vy = -Math.abs(p.vy) * 0.3; }
      if (p.age > 9 || dd < 14) { p.x = src[0] + (Math.random() - 0.5) * 50; p.y = src[1]; p.T = ins; p.age = 0; const vel = 160; if (pos === 'teto') { const s = Math.random() < 0.5 ? -1 : 1; p.vx = s * vel; p.vy = 12; } else if (pos === 'piso') { p.vx = (Math.random() - 0.5) * 40; p.vy = -vel * 0.8; } else { p.vx = vel; p.vy = (Math.random() - 0.4) * 20; p.x = src[0]; p.y = src[1] + (Math.random() - 0.5) * 40; } }
      g.fillStyle = corT(p.T); g.globalAlpha = 0.85; g.beginPath(); g.arc(p.x, p.y, 3, 0, TAU); g.fill(); g.globalAlpha = 1;
    });
    /* termômetros de altura: média das partículas em faixas */
    const faixas = [0, 0, 0], cont = [0, 0, 0]; P.forEach((p) => { const k = cl(Math.floor((p.y - y0) / h * 3), 0, 2); faixas[k] += p.T; cont[k]++; });
    ['alto', 'meio', 'baixo'].forEach((r, k) => texto(g, r + ': ' + (cont[k] ? f1(faixas[k] / cont[k], 1) : '—') + ' °C', x0 + w - 10, y0 + h * (k + 0.5) / 3, '#e2e8f0', 12, 'right'));
    texto(g, 'ρ insuflado (' + Math.round(ins) + ' °C) = ' + f1(rho(ins), 3) + ' kg/m³   ·   ρ da sala (' + Math.round(amb) + ' °C) = ' + f1(rho(amb), 3) + ' kg/m³', W / 2, 20, '#e2e8f0', 12.5, 'center');
    texto(g, (ins < amb ? 'mais denso → DESCE' : 'menos denso → SOBE'), src[0], pos === 'piso' ? y0 + h - 22 : src[1] + 26, ins < amb ? '#7dd3fc' : '#fca5a5', 12, 'center');
  }
  function densTexto(st) {
    const ins = st.modo === 'frio' ? st.tins : st.tq, dr = rho(ins) - rho(st.tamb);
    return '<h4>Por que o ar frio desce e o quente sobe</h4><p>Na mesma pressão, a densidade do ar é <b>ρ = p / (R·T)</b> (p ≈ 101 325 Pa, R = 287 J/(kg·K), T em kelvin). Mais quente → moléculas mais agitadas e afastadas → menos massa por m³. O ar a ' + Math.round(ins) + ' °C pesa ' + f1(rho(ins), 3) + ' kg/m³; o da sala, ' + f1(rho(st.tamb), 3) + ' kg/m³ — diferença de ' + f1(dr * 1000, 0) + ' g por m³.</p>'
      + '<p>Essa diferença dá um <b>empuxo</b> (como uma bolha na água): a aceleração vale g·(ρ<sub>sala</sub> − ρ<sub>ar</sub>)/ρ ≈ g·ΔT/T. Parece pouco (' + f1(9.81 * Math.abs(ins - st.tamb) / (st.tamb + 273.15), 2) + ' m/s²), mas age o tempo todo: o jato frio que sai do difusor “cola” no forro (efeito Coanda), espalha e depois <b>cai</b> devagar, misturando com o ar da sala.</p>'
      + '<h4>Consequências no projeto</h4><p>• <b>Frio pelo teto</b> funciona bem: o ar desce sozinho e mistura. • <b>Quente pelo teto</b> estratifica: o calor fica no alto e os pés ficam frios — para aquecer, prefira saída baixa ou jato bem forte para baixo. • O <b>retorno</b> perto de onde o ar “usado” se junta (alto, no calor; baixo, no frio) evita curto-circuito. • Em pé-direito alto, o ar quente acumulado no alto aumenta a carga — daí exaustores e lanternins.</p>'
      + '<p><i>Teste: mude a saída para o piso no modo quente e veja a camada morna subir; no modo frio pelo piso, o ar gelado fica rasteiro.</i></p>';
  }
  function dutosDesenhar(g, W, H, st) {
    const Q = st.vazao / 3600, v = st.vd, A = Q / v, hh = Math.sqrt(A / st.prop), ww = A / hh, De = 1.3 * Math.pow(ww * hh, 0.625) / Math.pow(ww + hh, 0.25);
    const sx = Math.min((W * 0.32) / Math.max(ww, 0.2), (H * 0.4) / Math.max(hh, 0.2), 400); g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.fillStyle = 'rgba(148,163,184,.15)'; const cx = W * 0.22, cy = H * 0.32; g.fillRect(cx - ww * sx / 2, cy - hh * sx / 2, ww * sx, hh * sx); g.strokeRect(cx - ww * sx / 2, cy - hh * sx / 2, ww * sx, hh * sx);
    g.beginPath(); g.arc(cx, cy, De * sx / 2, 0, TAU); g.strokeStyle = '#38bdf8'; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]);
    texto(g, Math.round(ww * 100) + ' × ' + Math.round(hh * 100) + ' cm', cx, cy + hh * sx / 2 + 16, '#e2e8f0', 13, 'center'); texto(g, 'circular equivalente Ø ' + Math.round(De * 100) + ' cm', cx, cy + hh * sx / 2 + 34, '#7dd3fc', 12, 'center');
    /* tronco com 3 derivações: cada uma leva 1/4 da vazão; mesma velocidade → a seção cai */
    const yT = H * 0.72, xs = W * 0.06, xe = W * 0.94, seg = (xe - xs) / 4; for (let i = 0; i < 4; i++) { const q = 1 - i / 4, hp = 34 * Math.sqrt(q); g.fillStyle = 'rgba(148,163,184,.22)'; g.fillRect(xs + i * seg, yT - hp / 2, seg, hp); g.strokeStyle = '#94a3b8'; g.strokeRect(xs + i * seg, yT - hp / 2, seg, hp); texto(g, Math.round(st.vazao * q) + ' m³/h', xs + i * seg + seg / 2, yT - hp / 2 - 10, '#cbd5e1', 11, 'center');
      if (i < 3) { const bx = xs + (i + 1) * seg - 10; g.fillRect(bx - 8, yT + 17 * Math.sqrt(q), 16, 40); g.strokeRect(bx - 8, yT + 17 * Math.sqrt(q), 16, 40); texto(g, Math.round(st.vazao / 4) + ' m³/h', bx, yT + 17 * Math.sqrt(q) + 52, '#93c5fd', 10.5, 'center'); } }
    for (let j = 0; j < 30; j++) { const u = ((st.t * v * 0.06 + j / 30) % 1), x = xs + u * (xe - xs), q = 1 - Math.floor(u * 4) / 4; g.fillStyle = '#7dd3fc'; g.beginPath(); g.arc(x, yT + Math.sin(j * 7.3) * 10 * Math.sqrt(q), 2.6, 0, TAU); g.fill(); }
    const ruido = v <= 4 ? ['silencioso (ramais, residências)', '#4ade80'] : v <= 6 ? ['bom para troncos de escritório', '#a3e635'] : v <= 8 ? ['tronco ruidoso — só acima de forro e com isolamento', '#facc15'] : ['muito ruidoso: casa de máquinas / indústria', '#f87171'];
    texto(g, 'velocidade ' + f1(v, 1) + ' m/s → ' + ruido[0], W * 0.6, H * 0.18, ruido[1], 13, 'center'); texto(g, 'seção A = Q / v = ' + f1(A, 3) + ' m²', W * 0.6, H * 0.26, '#e2e8f0', 13, 'center'); texto(g, '≈ ' + f1(st.vazao / 680, 1) + ' TR (1 TR ≈ 680 m³/h)', W * 0.6, H * 0.34, '#e2e8f0', 13, 'center');
  }
  function dutosTexto(st) {
    return '<h4>Vazão, velocidade e seção</h4><p>O duto é dimensionado pela continuidade: <b>Q = v · A</b>. Para levar ' + st.vazao + ' m³/h a ' + f1(st.vd, 1) + ' m/s é preciso uma seção de ' + f1(st.vazao / 3600 / st.vd, 3) + ' m². Duto pequeno demais = ar rápido = <b>ruído</b> e perda de pressão (o ventilador gasta mais); grande demais = caro e ocupa o entreforro.</p>'
      + '<p>Regra prática de vazão: ~400 pés³/min por tonelada de refrigeração (≈ 680 m³/h por TR = 12 000 BTU/h). Velocidades usuais: troncos 5–8 m/s, ramais 3–5 m/s, pescoço dos difusores 2–3 m/s.</p>'
      + '<h4>Retangular × circular</h4><p>O diâmetro equivalente (Huebscher) D<sub>e</sub> = 1,30·(a·b)<sup>0,625</sup>/(a+b)<sup>0,25</sup> dá o duto redondo com a mesma perda por metro. Dutos muito “achatados” (proporção > 4:1) perdem mais e vibram.</p>'
      + '<h4>Tronco que diminui</h4><p>A cada derivação sai parte do ar; o tronco é reduzido para manter a velocidade (método de velocidade) ou a perda por metro (método de igual atrito, ~0,8–1 Pa/m). <b>Registros</b> (dampers) em cada ramal fazem o <b>balanceamento</b>: sem eles o difusor mais perto da máquina recebe ar demais e o último, de menos.</p>';
  }
  const HIST_AR = [
    [-2500, 'Antiguidade', 'Egípcios penduravam esteiras molhadas nas janelas; romanos passavam água dos aquedutos nas paredes. Resfriamento por <b>evaporação</b>, sem máquina.'],
    [1758, 'Evaporação estudada', 'Benjamin Franklin e John Hadley mostram que a evaporação de líquidos voláteis (álcool, éter) baixa a temperatura de um termômetro abaixo de zero.'],
    [1834, 'Compressão de vapor', 'Jacob Perkins patenteia a máquina de refrigeração por compressão de vapor — o mesmo ciclo usado hoje.'],
    [1851, 'Gorrie e o gelo', 'O médico John Gorrie (Flórida) patenteia uma máquina de fazer gelo, pensada para refrescar doentes de febre amarela e malária. A morte do seu financiador impediu o sucesso comercial.'],
    [1902, 'Carrier', 'Willis Carrier (Buffalo Forge) projeta para a gráfica Sackett-Wilhelms (Brooklyn) um sistema que controla a <b>umidade</b>: o papel inchava entre as passadas de tinta e as cores saíam fora de registro. Patente “Apparatus for Treating Air” em 1906.'],
    [1906, '“Ar condicionado”', 'Stuart Cramer, engenheiro de tecelagens, usa a expressão “air conditioning” para o controle de umidade nas fábricas de fios.'],
    [1922, 'Chiller centrífugo e cinemas', 'Carrier lança o resfriador centrífugo (máquinas grandes e mais seguras). Os cinemas refrigerados viram atração de verão nos EUA nos anos 1920.'],
    [1928, 'CFC (“Freon”)', 'Midgley, Henne e McNary (General Motors/Frigidaire) sintetizam os clorofluorcarbonos: não inflamáveis e pouco tóxicos. Resolviam um problema real — amônia, dióxido de enxofre e cloreto de metila vazavam e matavam.'],
    [1932, 'Aparelho de janela', 'Os aparelhos de janela chegam ao mercado (patente de Schultz e Sherman), mas eram caros; só se popularizaram depois da Segunda Guerra.'],
    [1974, 'O buraco na camada de ozônio', 'Molina e Rowland mostram que o cloro dos CFC destrói o ozônio da estratosfera. Em 1985 o buraco sobre a Antártida é medido.'],
    [1976, 'Legionela', 'Surto de pneumonia num congresso em Filadélfia: a bactéria Legionella se espalhava pelas torres de resfriamento. Origem das regras de limpeza e manutenção.'],
    [1982, 'VRF e inverter', 'No Japão surgem o compressor <b>inverter</b> (velocidade variável) e o sistema VRF (vazão variável de refrigerante, 1982): várias evaporadoras numa só condensadora, com muito menos consumo.'],
    [1987, 'Protocolo de Montreal', 'Acordo para eliminar CFC e, depois, HCFC (R-22). Entram os HFC: R-134a, R-407C, R-410A — sem cloro, mas com alto GWP.'],
    [1998, 'Qualidade do ar no Brasil', 'Portaria 3.523/1998 do Ministério da Saúde: limpeza e manutenção dos sistemas; depois a Resolução ANVISA RE 9/2003 fixa padrões de qualidade do ar interior (renovação, CO₂, fungos).'],
    [2016, 'Emenda de Kigali', 'Os HFC entram no Protocolo de Montreal para redução gradual por causa do aquecimento global. Avançam R-32, R-290 (propano), CO₂ e HFO.'],
    [2018, 'Lei do PMOC', 'Lei 13.589/2018: todo edifício de uso público e coletivo climatizado precisa de um Plano de Manutenção, Operação e Controle (PMOC).'],
  ];
  function histDesenhar(g, W, H, st) {
    st._hits = []; const x0 = 30, x1 = W - 30, y = H * 0.5, i0 = HIST_AR.findIndex((e) => e[0] >= 1700); const evs = HIST_AR;
    const X = (i) => x0 + (x1 - x0) * i / (evs.length - 1); g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    evs.forEach((e, i) => { const x = X(i), on = st.sel === i, up = i % 2 === 0; g.fillStyle = on ? '#facc15' : (i < i0 ? '#94a3b8' : e[0] >= 1970 ? '#4ade80' : '#38bdf8'); g.beginPath(); g.arc(x, y, on ? 9 : 6, 0, TAU); g.fill();
      g.strokeStyle = '#334155'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (up ? -46 : 46)); g.stroke();
      texto(g, e[0] < 0 ? 'Antig.' : String(e[0]), x, y + (up ? -56 : 56), on ? '#facc15' : '#e2e8f0', 11.5, 'center'); texto(g, e[1].length > 16 ? e[1].slice(0, 15) + '…' : e[1], x, y + (up ? -72 : 72), '#94a3b8', 10.5, 'center');
      st._hits.push([x - 16, y - 82, x + 16, y + 82, i]); });
    const e = evs[st.sel] || evs[0]; texto(g, (e[0] < 0 ? 'Antiguidade' : e[0]) + ' — ' + e[1], W / 2, 24, '#facc15', 15, 'center'); texto(g, 'clique num ponto da linha do tempo', W / 2, H - 16, '#64748b', 11, 'center');
  }
  function histTexto(st) {
    const e = HIST_AR[st.sel] || HIST_AR[0];
    return '<h4>' + (e[0] < 0 ? 'Antiguidade' : e[0]) + ' — ' + e[1] + '</h4><p>' + e[2] + '</p><h4>Problemas e soluções, em resumo</h4><p>• Papel que inchava na gráfica → controle de <b>umidade</b> (Carrier). • Refrigerantes tóxicos e inflamáveis → CFC. • CFC destruindo o ozônio → HCFC e HFC (Montreal). • HFC aquecendo o planeta → R-32, propano, CO₂, HFO (Kigali). • Legionela e “síndrome do edifício doente” → limpeza, filtros, <b>renovação de ar</b> e PMOC. • Consumo de energia → inverter, VRF, selos de eficiência.</p>'
      + '<h4>Sistemas centrais hoje</h4><p><b>Split dutado</b> (uma evaporadora no entreforro e dutos para várias saídas), <b>self-contained</b> (gabinete único), <b>VRF</b> (várias unidades internas), <b>chiller + fan-coils</b> (água gelada, prédios grandes) e <b>rooftop</b> (no telhado, comum em lojas). Todos trocam o ar pelo mesmo princípio: ventilador, filtro, serpentina e dutos com insuflamento e retorno.</p>';
  }
  /* ── palcos 3D (Mini3D) ── */
  function sala3D(st) {
    sem3D(); const pa = palco(); if (!pa || !window.Mini3D) return; Mini3D.pronto().then(() => {
      if (!document.querySelector('.eL357')) return; const parts = { pts: null, dados: [] };
      M3 = Mini3D.criar(pa, { alvo: [0, 1.4, 0], dist: 9, yaw: 0.65, pitch: 0.42, aoQuadro: (dt0) => { const dt = st.pausa ? 0 : dt0 * st.vel; animarSala(parts, dt, st); } });
      if (!M3) return; const T = M3.T, M = Mini3D.M, C = M3.cena;
      const piso = M.caixa(T, 6, 0.05, 4, M.mat(T, 0x334155), 0, -0.025, 0); C.add(piso);
      const vid = M.mat(T, 0x94a3b8, { transparent: true, opacity: 0.12, side: T.DoubleSide, depthWrite: false }); [[0, 1.5, -2, 6, 3, 0.02], [-3, 1.5, 0, 0.02, 3, 4], [0, 3, 0, 6, 0.02, 4]].forEach(([x, y, z, w, h, d]) => C.add(M.caixa(T, w, h, d, vid, x, y, z)));
      const duto = M.caixa(T, 4.6, 0.3, 0.5, M.mat(T, 0xb7bdc2, { metalness: 0.5 }), -0.4, 2.78, -0.8); C.add(duto); [-1.4, 1.2].forEach((x) => { C.add(M.caixa(T, 0.6, 0.04, 0.6, M.mat(T, 0xf4f4f2), x, 2.52, 0.2)); C.add(M.cil(T, 0.1, 0.1, 0.3, M.mat(T, 0xb7bdc2), x, 2.68, 0.2)); });
      C.add(M.caixa(T, 0.8, 0.04, 0.5, M.mat(T, 0xfdba74), 2.4, 2.52, 1.3)); C.add(M.caixa(T, 0.9, 0.35, 1.1, M.mat(T, 0xe5e7eb), -2.6, 2.8, -0.8));
      const pes = M.mat(T, 0x60a5fa); C.add(M.cil(T, 0.22, 0.22, 1.2, pes, 0.4, 0.6, 0.8)); const cab = new T.Mesh(new T.SphereGeometry(0.16, 16, 10), M.mat(T, 0xf1c27d)); cab.position.set(0.4, 1.35, 0.8); C.add(cab);
      C.add(M.caixa(T, 1.6, 1.2, 0.05, M.mat(T, 0xfef08a, { emissive: 0x6b5a10 }), 1.4, 1.5, -1.98));
      const n = 600, geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), cor = new Float32Array(n * 3); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(cor, 3));
      parts.pts = new T.Points(geo, new T.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })); C.add(parts.pts);
      for (let i = 0; i < n; i++) parts.dados.push(novaP(i, st, Math.random() * 8));
      M3.rotulo(duto, 'duto de insuflamento'); M3.rotulo(piso, 'piso');
    });
  }
  function novaP(i, st, idade) {
    const fonte = i % 5; const frio = st.modo3 === 'frio';
    if (fonte < 3) { const dx = i % 2 ? -1.4 : 1.2, a = Math.random() * TAU; return { x: dx, y: 2.48, z: 0.2, vx: Math.cos(a) * 1.4, vy: 0, vz: Math.sin(a) * 1.4, T: frio ? 14 : 38, idade: idade || 0 }; }
    if (fonte === 3) return { x: 0.4 + (Math.random() - 0.5) * 0.3, y: 1.4, z: 0.8 + (Math.random() - 0.5) * 0.3, vx: 0, vy: 0.2, vz: 0, T: 34, idade: idade || 0 };
    return { x: 1.4 + (Math.random() - 0.5) * 1.5, y: 1 + Math.random() * 1.1, z: -1.9, vx: 0, vy: 0.1, vz: 0.15, T: 32, idade: idade || 0 };
  }
  function animarSala(parts, dt, st) {
    if (!parts.pts || !dt) return; const P3 = parts.pts.geometry.attributes.position.array, C3 = parts.pts.geometry.attributes.color.array, amb = 25;
    parts.dados.forEach((p, i) => { p.idade += dt; const ar = 9.81 * (p.T - amb) / (amb + 273.15) * 1.8; p.vy += ar * dt; p.vx *= 1 - dt * 0.5; p.vz *= 1 - dt * 0.5; p.vy *= 1 - dt * 0.7;
      const dx = 2.4 - p.x, dy = 2.5 - p.y, dz = 1.3 - p.z, dd = Math.hypot(dx, dy, dz) + 0.2; p.vx += dx / dd * 0.25 * dt; p.vy += dy / dd * 0.25 * dt; p.vz += dz / dd * 0.25 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.T += (amb - p.T) * dt / 5;
      if (p.y > 2.95) { p.y = 2.95; p.vy = -Math.abs(p.vy) * 0.2; } if (p.y < 0.03) { p.y = 0.03; p.vy = Math.abs(p.vy) * 0.2; } if (Math.abs(p.x) > 2.95) p.vx *= -0.5; if (Math.abs(p.z) > 1.95) p.vz *= -0.5; p.x = cl(p.x, -2.95, 2.95); p.z = cl(p.z, -1.95, 1.95);
      if (p.idade > 9 || dd < 0.45) Object.assign(p, novaP(i, st, 0));
      P3[i * 3] = p.x; P3[i * 3 + 1] = p.y; P3[i * 3 + 2] = p.z; const u = cl((p.T - 12) / 28, 0, 1); C3[i * 3] = 0.25 + 0.75 * u; C3[i * 3 + 1] = 0.55 - 0.15 * Math.abs(u - 0.5); C3[i * 3 + 2] = 1 - 0.8 * u; });
    parts.pts.geometry.attributes.position.needsUpdate = true; parts.pts.geometry.attributes.color.needsUpdate = true;
  }
  const PASSOS = [
    ['Tirantes na laje', 'Marca-se o caminho dos dutos e fixam-se <b>tirantes</b> (barras roscadas) na laje com chumbadores; cantoneiras ou perfilados vão sustentar a máquina e os dutos.'],
    ['Evaporadora dutada', 'A unidade interna fica suspensa no entreforro, com acesso para o filtro e a bandeja. Amortecedores de borracha nos tirantes evitam vibração na laje.'],
    ['Condensadora', 'Do lado de fora, ventilada e de preferência na sombra, sobre suporte ou base com coxins. A distância e o desnível até a evaporadora têm limites do fabricante.'],
    ['Linhas de cobre', 'Duas linhas isoladas (líquido e sucção). Brasa-se com <b>nitrogênio</b> passando (evita fuligem por dentro), testa-se a estanqueidade com pressão e faz-se <b>vácuo</b> antes de liberar o refrigerante.'],
    ['Dreno', 'O condensado escorre por gravidade: tubo com caimento de pelo menos 1% e sifão, até um ponto de descarte. Sem caimento, a bandeja transborda no forro.'],
    ['Plenum e lona', 'A saída da máquina recebe um plenum (caixa de distribuição) e uma <b>lona antivibração</b> que isola o duto do motor.'],
    ['Duto tronco', 'Chapas de aço galvanizado dobradas e unidas por flanges (TDC) ou painéis de lã/poliuretano. Cada trecho é pendurado nos tirantes e vedado nas juntas.'],
    ['Derivações e registros', 'Colarinhos com <b>registro</b> (damper) em cada ramal, para o balanceamento. O tronco vai sendo reduzido conforme o ar sai.'],
    ['Flexíveis e difusores', 'Dutos flexíveis curtos ligam os colarinhos aos plenos dos difusores no forro (curvas suaves, sem esmagar). Difusores de 4 vias espalham o ar no teto.'],
    ['Retorno e filtro', 'Grelha de retorno com filtro, plenum de retorno até a máquina. Pela norma de qualidade do ar, é preciso também tomada de <b>ar externo</b> (renovação).'],
    ['Isolamento', 'Os dutos de insuflamento recebem manta térmica aluminizada: sem ela o duto “sua” (condensação) e perde frio no entreforro.'],
    ['Partida e balanceamento', 'Liga-se, mede-se a vazão em cada difusor (anemômetro/balômetro) e ajustam-se os registros; confere-se a pressão, a corrente e a temperatura de insuflamento.'],
  ];
  function montagem3D(st) {
    sem3D(); const pa = palco(); if (!pa || !window.Mini3D) return; Mini3D.pronto().then(() => {
      if (!document.querySelector('.eL357')) return; const G = { grupos: [], ar: null, dados: [], ult: -1 };
      M3 = Mini3D.criar(pa, { alvo: [0, 1.8, 0], dist: 10, yaw: 0.8, pitch: 0.38, aoQuadro: (dt0) => { const dt = st.pausa ? 0 : dt0 * st.vel; if (G.ult !== st.passo) { G.ult = st.passo; G.grupos.forEach((g, i) => { g.visible = i < st.passo; }); if (G.ar) G.ar.visible = st.passo >= PASSOS.length; } if (G.ar && G.ar.visible) animarAr(G, dt); } });
      if (!M3) return; const T = M3.T, M = Mini3D.M, C = M3.cena, galv = M.mat(T, 0xb7bdc2, { metalness: 0.5, roughness: 0.4 }), ferro = M.mat(T, 0x334155), br = M.mat(T, 0xf4f4f2);
      C.add(M.caixa(T, 7, 0.15, 4.5, M.mat(T, 0x64748b, { transparent: true, opacity: 0.35 }), 0, 3.08, 0)); C.add(M.caixa(T, 7, 0.05, 4.5, M.mat(T, 0x1e293b), 0, -0.03, 0));
      C.add(M.caixa(T, 7, 0.02, 4.5, M.mat(T, 0xe2e8f0, { transparent: true, opacity: 0.12, depthWrite: false }), 0, 2.4, 0));
      const g = () => { const gr = new T.Group(); C.add(gr); G.grupos.push(gr); return gr; };
      let gr = g(); [[-2.9, -0.4], [-2.9, 0.4], [-0.6, 0], [0.6, 0], [1.8, 0], [2.4, -0.9]].forEach(([x, z]) => gr.add(M.cil(T, 0.012, 0.012, 0.35, ferro, x, 2.85, z)));
      gr = g(); gr.add(M.caixa(T, 0.7, 0.3, 1.1, M.mat(T, 0xe6e8ea), -2.9, 2.72, 0));
      gr = g(); gr.add(M.caixa(T, 0.85, 0.62, 0.32, M.mat(T, 0xeef0f2), -3.0, 0.36, -2.0)); gr.add(M.caixa(T, 0.9, 0.05, 0.38, ferro, -3.0, 0.03, -2.0));
      gr = g(); [0, 0.06].forEach((dz) => gr.add(M.tubo(T, [[-2.8, 2.66, -0.5 + dz], [-2.8, 2.66, -1.85 + dz], [-2.75, 0.5, -1.85 + dz]], 0.018, M.mat(T, 0x1f2937))));
      gr = g(); gr.add(M.tubo(T, [[-3.1, 2.6, 0.5], [-3.1, 2.5, 1.6], [-3.1, 0.2, 1.6]], 0.014, M.mat(T, 0xf1f5f9)));
      gr = g(); gr.add(M.caixa(T, 0.35, 0.36, 0.9, galv, -2.38, 2.72, 0)); gr.add(M.caixa(T, 0.05, 0.32, 0.62, M.mat(T, 0x111827), -2.53, 2.72, 0));
      gr = g(); gr.add(M.caixa(T, 4.4, 0.3, 0.6, galv, 0.0, 2.72, 0)); [-1.6, -0.4, 0.8, 2.0].forEach((x) => gr.add(M.caixa(T, 0.03, 0.34, 0.64, galv, x, 2.72, 0)));
      gr = g(); [-1.2, 0.6].forEach((x, i) => { const s = i ? -1 : 1; gr.add(M.cil(T, 0.1, 0.1, 0.12, galv, x, 2.72, s * 0.36)); gr.children[gr.children.length - 1].rotation.x = Math.PI / 2; gr.add(M.caixa(T, 0.02, 0.02, 0.1, M.mat(T, 0xdc2626), x, 2.84, s * 0.38)); });
      gr = g(); [[-1.2, 1], [0.6, -1], [2.4, 0]].forEach(([x, s]) => { if (s) gr.add(M.tubo(T, [[x, 2.72, s * 0.42], [x, 2.72, s * 0.9], [x, 2.62, s * 1.2]], 0.1, M.mat(T, 0xc9ced2, { metalness: 0.5 }))); gr.add(M.caixa(T, 0.6, 0.03, 0.6, br, x, 2.4, s * 1.2)); gr.add(M.caixa(T, 0.42, 0.18, 0.42, galv, x, 2.5, s * 1.2)); });
      gr = g(); gr.add(M.caixa(T, 0.4, 0.45, 0.9, galv, -3.45, 2.62, 0)); gr.add(M.caixa(T, 0.7, 0.03, 1.0, M.mat(T, 0xfdba74), -3.45, 2.4, 0));
      gr = g(); gr.add(M.caixa(T, 4.45, 0.33, 0.64, M.mat(T, 0xd4d8db, { metalness: 0.6, roughness: 0.3 }), 0.0, 2.72, 0));
      const n = 240, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); G.ar = new T.Points(geo, new T.PointsMaterial({ size: 0.07, color: 0x7dd3fc, transparent: true, opacity: 0.9, depthWrite: false })); C.add(G.ar);
      for (let i = 0; i < n; i++) G.dados.push({ t: Math.random() * 3, s: i % 3, a: Math.random() * TAU });
      G.grupos.forEach((x, i) => { x.visible = i < st.passo; }); G.ar.visible = st.passo >= PASSOS.length;
    });
  }
  function animarAr(G, dt) {
    const P3 = G.ar.geometry.attributes.position.array, dif = [[-1.2, 1.2], [0.6, -1.2], [2.4, 0]];
    G.dados.forEach((d, i) => { d.t += dt; if (d.t > 3) { d.t = 0; d.a = Math.random() * TAU; } const [x, z] = dif[d.s], t = d.t, r = 0.3 + t * 0.6; P3[i * 3] = x + Math.cos(d.a) * r; P3[i * 3 + 1] = 2.36 - t * t * 0.18; P3[i * 3 + 2] = z + Math.sin(d.a) * r; });
    G.ar.geometry.attributes.position.needsUpdate = true;
  }
  function arCentral(aba) {
    const def = { titulo: 'Sistema de ar central', icone: '🌬️', st: { sel: 'comp', text: 32, tset: 23, ref: 'r410a', lig: true, saida: 'teto', modo: 'frio', tins: 14, tq: 38, tamb: 25, ret: 'baixo', modo3: 'frio', vazao: 2040, vd: 5, prop: 2, passo: PASSOS.length },
      abas: [
        { k: 'ciclo', rot: '🔁 Ciclo', entrar: (st) => { sem3D(); cliqueNoCanvas(st); }, ctl: [{ k: 'text', rot: 'Ar externo (°C)', tipo: 'range', min: 20, max: 45, step: 1 }, { k: 'tset', rot: 'Ajuste (°C)', tipo: 'range', min: 16, max: 28, step: 1 }, { k: 'ref', rot: 'Refrigerante', tipo: 'select', ops: Object.keys(REFRIG).map((k) => [k, REFRIG[k][0]]) }, { k: 'lig', rot: 'Ligado', tipo: 'check' }], texto: cicloTexto, desenhar: cicloDesenhar },
        { k: 'dens', rot: '🌡️ Ar quente × frio', entrar: (st, volta) => { sem3D(); if (!volta) st._p = []; }, ctl: [{ k: 'modo', rot: 'Modo', tipo: 'select', ops: [['frio', 'Refrigerar'], ['quente', 'Aquecer']], acao: (st) => { st._p = []; } }, { k: 'saida', rot: 'Saída do ar', tipo: 'select', ops: [['teto', 'Difusor no teto'], ['parede', 'Grelha alta na parede'], ['piso', 'Grelha no piso']], acao: (st) => { st._p = []; } }, { k: 'ret', rot: 'Retorno', tipo: 'select', ops: [['baixo', 'baixo'], ['alto', 'alto']] }, { k: 'tins', rot: 'Ar frio (°C)', tipo: 'range', min: 10, max: 22, step: 1 }, { k: 'tq', rot: 'Ar quente (°C)', tipo: 'range', min: 28, max: 50, step: 1 }, { k: 'tamb', rot: 'Sala (°C)', tipo: 'range', min: 18, max: 32, step: 1 }], texto: densTexto, desenhar: densDesenhar },
        { k: 'sala', rot: '🏠 Sala em 3D', entrar: (st) => sala3D(st), ctl: [{ k: 'modo3', rot: 'Modo', tipo: 'select', ops: [['frio', 'Refrigerar (ar a 14 °C)'], ['quente', 'Aquecer pelo teto (38 °C)']] }],
          texto: () => '<h4>O fluxo dentro da sala (3D)</h4><p>Arraste para girar, Shift/botão direito para deslocar, roda para aproximar. Azul = ar frio; vermelho = ar quente; o retorno (laranja) fica no forro.</p><p>No modo <b>refrigerar</b>, o jato frio sai dos difusores, corre rente ao forro e desce, misturando-se; a pessoa e a janela ensolarada aquecem o ar, que sobe e é puxado pelo retorno. No modo <b>aquecer pelo teto</b>, o ar quente não desce: forma uma camada no alto e volta direto para o retorno — o famoso “curto-circuito” que deixa os pés frios.</p>',
          desenhar: (g, W, H) => { texto(g, 'carregando o 3D…', W / 2, H / 2, '#64748b', 13, 'center'); } },
        { k: 'dutos', rot: '📐 Dutos', entrar: () => sem3D(), ctl: [{ k: 'vazao', rot: 'Vazão (m³/h)', tipo: 'range', min: 200, max: 6800, step: 20 }, { k: 'vd', rot: 'Velocidade do ar (m/s)', tipo: 'range', min: 2, max: 10, step: 0.5 }, { k: 'prop', rot: 'Largura/altura', tipo: 'range', min: 1, max: 5, step: 0.5 }], texto: dutosTexto, desenhar: dutosDesenhar },
        { k: 'mont', rot: '🔧 Montagem 3D', entrar: (st) => montagem3D(st), ctl: [{ k: 'passo', rot: 'Etapa', tipo: 'range', min: 0, max: PASSOS.length, step: 1, fmt: (v) => v + '/' + PASSOS.length }],
          texto: (st) => { const p = PASSOS[cl(st.passo, 1, PASSOS.length) - 1]; return '<h4>Etapa ' + st.passo + ' — ' + (st.passo ? p[0] : 'nada montado') + '</h4><p>' + (st.passo ? p[1] : 'Mova a barra “Etapa” para montar o sistema peça por peça.') + '</p><h4>Todas as etapas</h4><ol>' + PASSOS.map((x, i) => '<li' + (i + 1 === st.passo ? ' style="color:#fde68a"' : '') + '>' + x[0] + '</li>').join('') + '</ol><p>No 3D do mapa, o objeto <b>Sistema de ar central</b> tem a mesma ideia: ◀ ▶ na etapa de montagem e a tecla E encaixa a próxima peça de duto.</p>'; },
          desenhar: (g, W, H) => { texto(g, 'carregando o 3D…', W / 2, H / 2, '#64748b', 13, 'center'); } },
        { k: 'hist', rot: '📜 História', entrar: (st) => { sem3D(); if (typeof st.sel !== 'number') st.sel = 4; cliqueNoCanvas(st); }, ctl: [], texto: histTexto, desenhar: histDesenhar },
      ],
      roteiro: [
        { aba: 'ciclo', st: { sel: 'evap' }, txt: 'Dentro da sala, o evaporador gelado tira calor do ar: o refrigerante evapora.' },
        { aba: 'ciclo', st: { sel: 'comp' }, txt: 'O compressor aspira esse vapor e o comprime: ele sai muito quente e em alta pressão.' },
        { aba: 'ciclo', st: { sel: 'cond' }, txt: 'No condensador, lá fora, o gás quente entrega o calor ao ar externo e vira líquido.' },
        { aba: 'ciclo', st: { sel: 'valv' }, txt: 'Na válvula de expansão a pressão cai de uma vez e o líquido fica gelado de novo. O ciclo recomeça.' },
        { aba: 'dens', st: { modo: 'frio', saida: 'teto', _p: [] }, txt: 'Ar frio é mais denso: saindo pelo teto, ele desce e se mistura com o ar da sala.' },
        { aba: 'dens', st: { modo: 'quente', saida: 'teto', _p: [] }, txt: 'Ar quente é menos denso: saindo pelo teto, fica preso lá em cima. Para aquecer, a saída baixa é melhor.' },
        { aba: 'dutos', st: { vazao: 2040, vd: 5 }, txt: 'Os dutos são calculados por Q = v × A: três toneladas de refrigeração pedem cerca de 2 000 m³/h.' },
        { aba: 'mont', st: { passo: 7 }, txt: 'A montagem segue uma ordem: suportes, máquinas, cobre, dreno, plenum e o duto tronco…' },
        { aba: 'mont', st: { passo: 12 }, txt: '…depois derivações, difusores, retorno, isolamento e, por fim, o balanceamento com o sistema ligado.' },
        { aba: 'hist', st: { sel: 4 }, txt: 'Tudo começou com um problema de umidade numa gráfica, resolvido por Willis Carrier em 1902.' },
      ] };
    return abrirLab(def, aba || 'ciclo');
  }

  /* ══════════════════════════ LUMINÁRIA PÉTALA ══════════════════════════ */
  const HIST_LUZ = [
    [-400000, 'Fogo', 'Fogueiras e tochas: luz e calor juntos, muita fumaça, pouca luz útil.'],
    [-15000, 'Lamparinas de pedra', 'Pedras côncavas com gordura animal e pavio de musgo (há exemplares em cavernas como Lascaux).'],
    [-700, 'Candeias a óleo', 'Lamparinas de barro com azeite e pavio — as romanas tinham bico e alça. No Brasil, a candeia de ferro com óleo de mamona ou de baleia durou até o século XIX.'],
    [1667, 'Lanternas de rua em Paris', 'Ordem real para lanternas com velas nas ruas de Paris: iluminação pública como segurança.'],
    [1780, 'Lampião de Argand', 'Aimé Argand cria o pavio tubular com chaminé de vidro: o ar entra por dentro e por fora, a chama queima limpa e muito mais forte.'],
    [1807, 'Gás de hulha', 'Primeiras ruas iluminadas a gás em Londres (Pall Mall). No Rio de Janeiro, a iluminação a gás começa em 1854 (Barão de Mauá).'],
    [1878, 'Arco voltaico nas ruas', 'As “velas de Yablochkov” (arco entre carvões) iluminam a Avenue de l\'Opéra, em Paris. Luz fortíssima, mas o carvão gastava e precisava troca.'],
    [1879, 'Incandescente', 'Edison e Swan tornam práticas as lâmpadas de filamento. Em 1883, Campos dos Goytacazes (RJ) é a primeira cidade da América do Sul com iluminação pública elétrica.'],
    [1901, 'Vapor de mercúrio', 'Peter Cooper Hewitt faz a lâmpada de vapor de mercúrio de baixa pressão; as de alta pressão (luz branco-azulada) dominam as ruas a partir dos anos 1930.'],
    [1932, 'Sódio de baixa pressão', 'Desenvolvida desde 1920 (Arthur Compton) — o sódio atacava o vidro comum, até surgir um vidro resistente (Pirani, 1931). A Philips a produz comercialmente na Holanda em 1932: luz amarela monocromática, eficiente, mas sem cores.'],
    [1964, 'Vapor metálico', 'Iodetos metálicos somados ao mercúrio dão luz branca com boa reprodução de cores; lançada nos EUA em meados dos anos 1960.'],
    [1965, 'Sódio de alta pressão', 'O tubo de arco de <b>alumina</b> translúcida (Lucalox, de Robert Coble, GE, 1955) resiste ao sódio quente. Demonstração em 1959 e venda a partir de 1964–65: luz dourada, ~100 lm/W, longa vida. Virou a luz das cidades.'],
    [2010, 'LED', 'Módulos LED substituem as lâmpadas de descarga: ligam na hora, permitem dimerização e telegestão, sem mercúrio. Muitas luminárias “pétala” recebem lâmpadas LED de rosca E40 no lugar da de sódio.'],
  ];
  function histLuzDesenhar(g, W, H, st) {
    st._hits = []; const x0 = 30, x1 = W - 30, y = H * 0.55, evs = HIST_LUZ, X = (i) => x0 + (x1 - x0) * i / (evs.length - 1);
    g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    evs.forEach((e, i) => { const x = X(i), on = st.sel === i, up = i % 2 === 0, cor = i < 3 ? '#f97316' : i < 6 ? '#facc15' : i < 8 ? '#fde68a' : i < 12 ? '#fbbf24' : '#e0f2fe';
      const fl = 0.7 + 0.3 * Math.sin(st.t * 9 + i * 2); g.fillStyle = cor; g.globalAlpha = on ? 1 : 0.85; g.beginPath(); g.arc(x, y, (on ? 10 : 6) * (i < 6 ? fl : 1), 0, TAU); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = '#334155'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (up ? -44 : 44)); g.stroke();
      texto(g, e[0] < 0 ? (e[0] < -100000 ? 'pré-hist.' : Math.abs(e[0]) + ' a.C.') : String(e[0]), x, y + (up ? -54 : 54), on ? '#facc15' : '#e2e8f0', 11, 'center'); texto(g, e[1].length > 15 ? e[1].slice(0, 14) + '…' : e[1], x, y + (up ? -70 : 70), '#94a3b8', 10.5, 'center');
      st._hits.push([x - 16, y - 80, x + 16, y + 80, i]); });
    const e = evs[st.sel] || evs[0]; texto(g, e[1], W / 2, 24, '#facc15', 15, 'center'); texto(g, 'clique num ponto da linha do tempo', W / 2, H - 14, '#64748b', 11, 'center');
  }
  const ESPEC = { lps: [[589, 1, 4]], vs: [[470, 0.12, 30], [498, 0.18, 10], [569, 0.5, 8], [589, 0.35, 14], [600, 0.9, 22], [620, 0.4, 25], [819, 0.3, 6]], vm: [[436, 0.6, 4], [470, 0.4, 25], [535, 0.7, 6], [546, 0.9, 4], [580, 0.7, 10], [620, 0.5, 30], [680, 0.3, 20]], led: [[450, 1, 10], [560, 0.75, 55], [620, 0.35, 40]] };
  const LAMPS_D = { vs: ['Sódio alta pressão', 300, 0.12, 100], lps: ['Sódio baixa pressão', 600, 0.05, 180], vm: ['Vapor metálico', 240, 0.15, 90], led: ['LED', 0.2, 1, 150] };
  function descDesenhar(g, W, H, st, dt) {
    const L = LAMPS_D[st.tipo] || LAMPS_D.vs; st.quente = st.quente || 0; if (st.lig) st.tl = (st.tl || 0) + dt; else { st.tl = 0; st.aceso = false; }
    const esperando = st.lig && st.tipo !== 'led' && st.quente > 0.3 && !st.aceso; if (!st.lig || esperando) { st.quente = Math.max(0, st.quente - dt / 1.2); if (esperando) st.tl = 0; }
    const tAq = L[1] / 60, u = st.lig && !esperando ? cl((st.tl - (st.tipo === 'led' ? 0 : 0.6)) / tAq, 0, 1) : 0; if (u > 0) { st.aceso = true; st.quente = 1; }
    /* lâmpada e tubo de arco */
    const cx = W * 0.28, cy = H * 0.36, Lw = W * 0.38; g.fillStyle = 'rgba(226,232,240,.08)'; g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, Lw / 2, 42, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#9ca3af'; g.fillRect(cx + Lw / 2 - 6, cy - 22, 46, 44); for (let i = 0; i < 6; i++) { g.fillStyle = '#6b7280'; g.fillRect(cx + Lw / 2 + 2 + i * 7, cy - 24, 3, 48); }
    const corA = st.tipo === 'lps' ? [255, 190, 60] : st.tipo === 'vm' ? [230, 236, 255] : st.tipo === 'led' ? [255, 244, 224] : [255, 170, 80], cor0 = st.tipo === 'vs' ? [190, 150, 255] : st.tipo === 'lps' ? [255, 80, 80] : [160, 190, 255];
    const mix = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
    const brilho = st.lig ? (u > 0 ? 0.25 + 0.75 * u : 0) : 0; if (brilho > 0) { const gr = g.createRadialGradient(cx, cy, 4, cx, cy, Lw * 0.6); gr.addColorStop(0, mix(cor0, corA, u).replace('rgb', 'rgba').replace(')', ',' + (0.55 * brilho) + ')')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx - Lw, cy - Lw, Lw * 2, Lw * 2); }
    if (st.tipo !== 'led') { g.fillStyle = brilho > 0 ? mix(cor0, corA, u) : '#475569'; g.fillRect(cx - Lw * 0.22, cy - 7, Lw * 0.44, 14); texto(g, st.tipo === 'lps' ? 'tubo em U (vidro resistente ao sódio)' : st.tipo === 'vm' ? 'tubo de quartzo/cerâmica com iodetos' : 'tubo de arco de alumina (Lucalox)', cx, cy + 60, '#94a3b8', 11, 'center'); }
    else { for (let i = 0; i < 18; i++) { g.fillStyle = brilho > 0 ? '#fff6da' : '#64748b'; g.fillRect(cx - Lw * 0.3 + i * Lw * 0.6 / 18, cy - 14 + (i % 2) * 18, 8, 8); } texto(g, 'chips LED + driver eletrônico', cx, cy + 60, '#94a3b8', 11, 'center'); }
    /* circuito: reator e ignitor */
    const pulso = st.lig && st.tipo !== 'led' && u === 0 && !esperando && (st.tl % 0.25) < 0.04;
    texto(g, st.tipo === 'led' ? 'driver: 220 V CA → corrente contínua' : 'reator (limita a corrente) + ignitor (pulsos de ' + (st.tipo === 'vm' ? '4' : '3') + '–4,5 kV)', W * 0.28, H * 0.12, pulso ? '#facc15' : '#cbd5e1', 12, 'center');
    if (pulso) { g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(cx - Lw * 0.22 + i * Lw * 0.44 / 7, cy + (i % 2 ? -12 : 12)); g.stroke(); }
    /* curva de luz no tempo */
    const gx = W * 0.06, gy = H * 0.62, gw = W * 0.44, gh = H * 0.28; g.strokeStyle = '#334155'; g.strokeRect(gx, gy, gw, gh); texto(g, 'luz (% do fluxo) × tempo (' + (st.tipo === 'led' ? 's' : 'min') + ')', gx, gy - 10, '#94a3b8', 11);
    g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 100; i++) { const tt = i / 100 * tAq * 1.4, uu = cl((tt - 0.6 * (st.tipo === 'led' ? 0 : 1)) / tAq, 0, 1); const x = gx + i / 100 * gw, y = gy + gh - (uu > 0 ? 0.25 + 0.75 * uu : 0) * gh; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    if (st.lig) { const xx = gx + cl(st.tl / (tAq * 1.4), 0, 1) * gw; g.strokeStyle = '#f87171'; g.beginPath(); g.moveTo(xx, gy); g.lineTo(xx, gy + gh); g.stroke(); }
    /* espectro */
    const sx = W * 0.56, sy = H * 0.62, sw = W * 0.4, sh = H * 0.28; for (let i = 0; i < sw; i++) { const nm = 380 + i / sw * 400; g.fillStyle = 'hsl(' + Math.round(cl(270 - (nm - 380) / 320 * 270, 0, 270)) + ',85%,' + (nm > 700 ? 20 : 45) + '%)'; g.fillRect(sx + i, sy + sh + 4, 1, 6); }
    g.strokeStyle = '#334155'; g.strokeRect(sx, sy, sw, sh); texto(g, 'espectro (380–780 nm)', sx, sy - 10, '#94a3b8', 11);
    g.strokeStyle = 'rgb(' + corA.join(',') + ')'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= sw; i += 2) { const nm = 380 + i / sw * 400; let v = 0; (ESPEC[st.tipo] || []).forEach(([c, a, w]) => { v += a * Math.exp(-((nm - c) * (nm - c)) / (2 * w * w)); }); const y = sy + sh - cl(v, 0, 1) * sh * 0.92 * Math.max(0.05, brilho); if (i) g.lineTo(sx + i, y); else g.moveTo(sx + i, y); } g.stroke();
    texto(g, L[0] + ' · ~' + L[3] + ' lm/W · ' + (!st.lig ? 'desligada' : u === 0 && st.tipo !== 'led' ? (esperando ? 'quente demais para reacender — esfriando…' : 'partida: ignitor pulsando') : u < 1 ? 'aquecendo ' + Math.round(u * 100) + '%' : 'regime'), W * 0.72, H * 0.12, '#e2e8f0', 12.5, 'center');
  }
  function descTexto(st) {
    return '<h4>Como acende uma lâmpada de descarga</h4><p>Não há filamento: a luz vem de um <b>arco elétrico</b> dentro de um tubo com gás e metais. Frio, o gás não conduz — o <b>ignitor</b> dá pulsos de alguns quilovolts até o arco “furar” o gás de partida (xenônio ou neônio, luz fraca rosada ou azulada). O arco esquenta o tubo, o mercúrio e o sódio evaporam, a pressão sobe e a luz fica forte e dourada em <b>3 a 5 minutos</b>.</p>'
      + '<p>Sem o <b>reator</b> (uma bobina), a corrente do arco cresceria sem limite e a lâmpada se destruiria: a descarga tem resistência negativa. Por isso a caixa da luminária tem, do lado do poste, o reator, o ignitor e o capacitor (corrige o fator de potência).</p>'
      + '<p><b>Reacender quente</b>: com o tubo quente a pressão é alta e o ignitor não consegue abrir o arco; é preciso esperar ~1 minuto esfriar. Desligue e religue na simulação para ver.</p>'
      + '<h4>Os testes até uma lâmpada usável</h4><p>O vapor de sódio é o mais eficiente na região amarela, onde o olho é mais sensível, mas o sódio quente <b>ataca o vidro e o quartzo</b>, que escurecem e trincam. A baixa pressão só deu certo com vidros especiais (1931–32). A alta pressão esperou a <b>alumina translúcida</b> (Lucalox, 1955) e uma forma de vedar as pontas do tubo de cerâmica com os eletrodos — só então (1964–65) virou produto.</p>'
      + '<p>Sódio baixa pressão: luz de uma cor só (589 nm) — tudo fica amarelo e cinza. Sódio alta pressão: dourada, cores razoáveis. Vapor metálico: branca, boas cores. LED: liga na hora, sem mercúrio.</p>';
  }
  function opticaDesenhar(g, W, H, st) {
    const R = 0.128, yL = 0.049, esc = Math.min(W * 0.32 / R, H * 0.25 / R), cx = W * 0.5, cy = H * 0.2, P = (x, y) => [cx + x * esc, cy - y * esc];
    g.strokeStyle = st.refl ? '#e2e8f0' : '#334155'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R * esc, Math.PI, 0); g.stroke(); g.strokeStyle = '#64748b'; g.lineWidth = 1; g.strokeRect(cx - 0.175 * esc, cy - 0.13 * esc, 0.35 * esc, 0.151 * esc);
    g.fillStyle = 'rgba(148,163,184,.25)'; g.fillRect(cx - 0.17 * esc, cy + 0.0 * esc, 0.34 * esc, 4);
    const chao = H * 0.92, alt = st.altura, hist = new Array(60).fill(0), larg = 16, n = 90; let uteis = 0;
    const [lx, ly] = P(0, yL); g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(lx, ly, 5, 0, TAU); g.fill();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI + (i + 0.5) / n * TAU; let px = 0, py = yL, dx = Math.cos(a), dy = Math.sin(a), pts = [[px, py]], ok = true;
      for (let b = 0; b < 4; b++) { if (dy < 0) break; if (!st.refl) { ok = false; break; } const B = 2 * (px * dx + py * dy), C = px * px + py * py - R * R, t = (-B + Math.sqrt(B * B - 4 * C)) / 2; px += dx * t; py += dy * t; pts.push([px, py]); const nx = px / R, ny = py / R, dn = dx * nx + dy * ny; dx -= 2 * dn * nx; dy -= 2 * dn * ny; px += dx * 1e-6; py += dy * 1e-6; }
      if (!ok) { const tt = (0.13 - py) / Math.max(dy, 1e-3), qx = px + dx * tt; const [ax, ay] = P(0, yL), [bx, by] = P(qx, 0.13); g.strokeStyle = 'rgba(100,116,139,.25)'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); continue; }
      if (dy >= 0) continue; const t0 = -py / dy; px += dx * t0; py = 0; pts.push([px, py]); if (Math.abs(px) > 0.17) continue;
      const xg = px + dx * (alt / -dy); const bin = Math.floor((xg + larg / 2) / larg * hist.length); if (bin >= 0 && bin < hist.length) { uteis++; } if (bin >= 0 && bin < hist.length) hist[bin] += 1 / Math.max(0.3, Math.hypot(xg, alt)) * (pts.length > 2 ? 0.85 : 1);
      g.strokeStyle = pts.length > 2 ? 'rgba(250,204,21,.55)' : 'rgba(253,230,138,.35)'; g.lineWidth = 1; g.beginPath(); pts.forEach(([x, y], k) => { const [qx, qy] = P(x, y); if (k) g.lineTo(qx, qy); else g.moveTo(qx, qy); }); const [ex, ey] = P(px + dx * 0.25, py + dy * 0.25); g.lineTo(ex, ey); g.stroke();
    }
    const mx = Math.max(...hist, 0.01), gx = W * 0.08, gw = W * 0.84, gh = H * 0.3; g.fillStyle = 'rgba(250,204,21,.7)'; hist.forEach((v, i) => { const hh = v / mx * gh; g.fillRect(gx + i * gw / hist.length, chao - hh, gw / hist.length - 1, hh); });
    g.strokeStyle = '#475569'; g.beginPath(); g.moveTo(gx, chao); g.lineTo(gx + gw, chao); g.stroke(); texto(g, 'luz no chão (−8 m … +8 m), poste de ' + f1(alt, 1) + ' m', W / 2, chao + 12, '#94a3b8', 11, 'center');
    texto(g, 'luz útil que chega na faixa: ' + Math.round(uteis / n * 100) + '% dos raios (com ' + (st.refl ? 'refletor' : 'refletor tirado') + ')', W / 2, 18, '#e2e8f0', 12.5, 'center');
  }
  function opticaTexto(st) {
    return '<h4>O refletor da luminária pétala</h4><p>A lâmpada fica <b>abaixo do eixo</b> do meio cilindro espelhado. A metade da luz que sai para baixo passa direto pelo vidro; a que sobe bate no refletor e é rebatida para baixo — sem ele, essa metade iluminaria o céu (poluição luminosa) ou o interior da caixa.</p>'
      + '<p>Os dois <b>semicírculos inclinados</b> das pontas fazem o mesmo no comprimento da caixa: inclinados, devolvem a luz que iria para as paredes da frente e de trás e a jogam para a rua. A <b>dobra</b> de 1,5 cm na base de cada um prende a peça e fecha a fresta.</p>'
      + '<p>A <b>moldura com borracha</b> e a tampa de vidro vedam contra poeira e insetos (que sujariam o refletor) e chuva. A presilha de pressão mantém o vidro apertado na borracha e abre sem ferramenta para a troca da lâmpada.</p><p><i>Interaja: tire o refletor (caixa de seleção) e compare o histograma no chão; mude a altura do poste.</i></p>';
  }
  function luminaria(aba) {
    const def = { titulo: 'Luminária pública pétala', icone: '💡', st: { sel: 11, tipo: 'vs', lig: true, refl: true, altura: 3.4 },
      abas: [
        { k: 'hist', rot: '📜 História', entrar: (st) => { sem3D(); if (typeof st.sel !== 'number') st.sel = 11; cliqueNoCanvas(st); }, ctl: [],
          texto: (st) => { const e = HIST_LUZ[st.sel] || HIST_LUZ[0]; return '<h4>' + e[1] + '</h4><p>' + e[2] + '</p><h4>A luminária “pétala” (shoebox)</h4><p>Caixa retangular de alumínio ou aço com refletor e vidro plano embaixo, no topo de um poste curto com braço. Por ter vidro plano e refletor interno, joga a luz para baixo e quase nada para o céu (corte de luz). Usada em praças, estacionamentos e vias de pedestres — no modelo das fotos, poste de ~3 m com lâmpada E40 horizontal.</p>'; }, desenhar: histLuzDesenhar },
        { k: 'desc', rot: '⚡ Lâmpada de descarga', entrar: (st, volta) => { sem3D(); if (!volta) st.tl = 0; }, ctl: [{ k: 'tipo', rot: 'Lâmpada', tipo: 'select', ops: Object.keys(LAMPS_D).map((k) => [k, LAMPS_D[k][0]]), acao: (st) => { st.tl = 0; st.quente = 0; } }, { k: 'lig', rot: 'Ligada', tipo: 'check', acao: (st) => { st.tl = 0; } }], texto: descTexto, desenhar: descDesenhar },
        { k: 'opt', rot: '🔦 Óptica do refletor', entrar: () => sem3D(), ctl: [{ k: 'refl', rot: 'Com refletor', tipo: 'check' }, { k: 'altura', rot: 'Altura (m)', tipo: 'range', min: 2.5, max: 8, step: 0.1 }], texto: opticaTexto, desenhar: opticaDesenhar },
      ],
      roteiro: [
        { aba: 'hist', st: { sel: 0 }, txt: 'A primeira iluminação foi o fogo: tochas e fogueiras.' }, { aba: 'hist', st: { sel: 5 }, txt: 'No século XIX as ruas passam a ter lampiões a gás.' },
        { aba: 'hist', st: { sel: 7 }, txt: 'A eletricidade traz o arco e a lâmpada incandescente; Campos dos Goytacazes acende em 1883.' }, { aba: 'desc', st: { tipo: 'vs', lig: true, tl: 0 }, txt: 'A lâmpada de sódio precisa de um ignitor para partir e leva minutos para chegar ao brilho total.' },
        { aba: 'opt', st: { refl: true }, txt: 'O refletor em meio cilindro rebate para a rua a luz que subiria.' },
      ] };
    return abrirLab(def, aba || 'hist');
  }

  window.Estudo362I = { arCentral, luminaria, rho };
  (function reg(n) { if (window.EstudoLab357 && EstudoLab357.registrar) { EstudoLab357.registrar('ar-central362', 'Ar central: ciclo, ar quente × frio, dutos, montagem 3D e história', () => arCentral()); EstudoLab357.registrar('luminaria-petala362', 'Luminária pétala: história da iluminação, lâmpadas de descarga e óptica', () => luminaria()); } else if (n < 160) setTimeout(() => reg(n + 1), 250); })(0);
})();
