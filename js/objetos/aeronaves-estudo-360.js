/* js/objetos/aeronaves-estudo-360.js — [360ª, lote F] MODO ESTUDO DAS AERONAVES (window.AeronavesEstudo360)
 *
 * Pedido (verbatim, trecho): "Faça o modo estudo desses objetos no estilo do modo estudo feito para o objeto televisão de tubo."
 * Usa a janela de estudo no estilo da TV de tubo (js/objetos/estudo-lab-357.js — abas no alto, velocidade/pausa, palco animado à esquerda,
 * explicação à direita e "▶ Roteiro guiado" com voz opcional). Abas:
 *   📜 Linha do tempo  — de 1783 a hoje, por tipo (balão/dirigível, avião, jatinho, helicóptero): problema → decisão → resultado;
 *   🪽 Sustentação     — perfil de asa com o ar passando (partículas), ângulo de ataque e velocidade: L = ½ ρ v² S CL, o ESTOL;
 *   🎮 Três eixos      — arfagem, rolagem e guinada: torção das asas (Wright) × ailerons (14-bis/Blériot) × profundor e leme;
 *   🔥 Propulsão       — pistão + hélice, turbojato e turbofan (razão de bypass) com o ar atravessando o motor;
 *   🚁 Rotor           — coletivo e cíclico (o disco inclina), torque × rotor de cauda/tandem, dissimetria de sustentação e autorrotação;
 *   🎈 Flutuação       — empuxo de Arquimedes com ar quente, hidrogênio ou hélio: volume × carga;
 *   ⚠️ Problemas       — fadiga do metal (janela quadrada × redonda), barreira do som, cauda em T e estol profundo, ressonância de solo.
 * Registrado no 📖 Documentação de 'aviao', 'aviao-jatinho', 'dirigivel' e 'helicoptero' (window.ObjDocsEstudos — entra também no Canal Saber).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const EL = () => window.EstudoLab357;
  const fmt = (v, c) => (Math.round(v * Math.pow(10, c || 0)) / Math.pow(10, c || 0)).toLocaleString('pt-BR');

  /* ─────────────── linha do tempo ─────────────── */
  const EVENTOS = [
    [1783, 'balao', 'Montgolfier: ar quente', 'Primeiro voo tripulado (Paris, 21/11). Sem direção: vai com o vento.'],
    [1783, 'balao', 'Charles: hidrogênio', 'Balão de gás leve (dezembro de 1783) — sobe mais e por mais tempo que o de ar quente.'],
    [1852, 'balao', 'Giffard: dirigível a vapor', '27 km a ~10 km/h; motor pesado, não vence o vento contrário.'],
    [1891, 'aviao', 'Lilienthal: planadores', '~2 000 voos planados e tabelas de sustentação; controle pelo corpo.'],
    [1901, 'balao', 'Santos-Dumont nº 6', 'Contorna a Torre Eiffel; balonete de ar mantém a forma do envelope.'],
    [1903, 'aviao', 'Wright Flyer', 'Controle nos 3 eixos (torção das asas); túnel de vento próprio; trilho/catapulta.'],
    [1906, 'aviao', '14-bis', 'Decolagem por meios próprios, com rodas, homologada (220 m, 12/11).'],
    [1907, 'heli', 'Cornu', 'Dois rotores contra-rotativos; ~20 s a 30 cm do chão, sem controle.'],
    [1909, 'aviao', 'Blériot XI', 'Atravessa a Mancha; hélice tratora na frente vira o padrão.'],
    [1923, 'heli', 'Autogiro de La Cierva', 'Rotor livre com pás ARTICULADAS: resolve a dissimetria de sustentação.'],
    [1936, 'aviao', 'DC-3', 'Monocoque de alumínio; primeiro avião lucrativo só com passageiros.'],
    [1936, 'balao', 'Zeppelin rígido (LZ 129)', 'Gigante de 245 m com hidrogênio; incêndio em 1937 encerra a era.'],
    [1939, 'heli', 'Sikorsky VS-300', 'Rotor único + rotor de cauda; cíclico e coletivo: o padrão.'],
    [1939, 'aviao', 'Primeiro jato (He 178)', 'Turbojato de von Ohain; Whittle na Inglaterra em paralelo.'],
    [1946, 'heli', 'Bell 47', 'Primeiro helicóptero civil certificado; barra estabilizadora.'],
    [1947, 'aviao', 'Bell X-1 rompe a barreira do som', 'Mach 1,06; profundor todo-móvel resolve a perda de controle transônica.'],
    [1952, 'aviao', 'Comet', 'Primeiro jato comercial; quedas por fadiga do metal (1954).'],
    [1956, 'heli', 'UH-1 turboeixo', 'Turbina: muito mais potência por quilo.'],
    [1958, 'aviao', 'Boeing 707', 'Asa enflechada, motores em pilones, janelas redondas.'],
    [1962, 'heli', 'CH-47 tandem', 'Dois rotores, sem rotor de cauda: carga pesada.'],
    [1963, 'jato', 'Learjet 23', 'Jatinho executivo: motores na cauda, cauda em T, tanques na ponta.'],
    [1969, 'aviao', 'Concorde · 747', 'Mach 2 com asa delta; o 747 inaugura os turbofans de alto bypass.'],
    [1987, 'aviao', 'A320 fly-by-wire', 'Comandos elétricos com proteção do envelope de voo.'],
    [1997, 'balao', 'Semirrígido moderno ("Nimbo SR-97", fictício)', 'Semirrígido, hélio, hélices vetoráveis.'],
    [2008, 'jato', 'Jatos leves (VLJ)', 'Monopiloto, cabine de vidro.'],
    [2015, 'jato', 'Motores sobre a asa ("Garça GJ-5", fictício)', 'Motores sobre a asa reduzem o arrasto.'],
    [2016, 'aviao', 'Geração neo/MAX', 'Turbofans ~11:1 e sharklets: 15–20 % menos combustível.'],
  ];
  const COR = { balao: '#f59e0b', aviao: '#38bdf8', jato: '#a78bfa', heli: '#34d399' };
  const NOME = { balao: 'balões e dirigíveis', aviao: 'aviões', jato: 'jatinhos', heli: 'helicópteros' };
  const TIPO_FILTRO = { aviao: 'aviao', 'aviao-jatinho': 'jato', dirigivel: 'balao', helicoptero: 'heli' };

  function abaHistoria() {
    return { k: 'historia', rot: '📜 Linha do tempo', ctl: [{ k: 'filtro', rot: 'Mostrar', tipo: 'select', ops: [['todos', 'tudo'], ['balao', 'balões e dirigíveis'], ['aviao', 'aviões'], ['jato', 'jatinhos'], ['heli', 'helicópteros']] }],
      desenhar(g, W, H, st) {
        const D = EL().D, x0 = 40, x1 = W - 30, a0 = 1775, a1 = 2025, X = (a) => x0 + (a - a0) / (a1 - a0) * (x1 - x0), lin = ['balao', 'aviao', 'jato', 'heli'];
        D.texto(g, 'Como as máquinas voadoras resolveram seus problemas', W / 2, 22, '#e2e8f0', 15, 'center');
        lin.forEach((t, i) => { const y = 70 + i * (H - 120) / 4; g.strokeStyle = 'rgba(148,163,184,.25)'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); D.texto(g, NOME[t], x0, y - 14, COR[t], 11); });
        for (let a = 1775; a <= 2025; a += 25) { D.texto(g, String(a), X(a), H - 24, '#64748b', 10, 'center'); g.strokeStyle = 'rgba(100,116,139,.2)'; g.beginPath(); g.moveTo(X(a), 50); g.lineTo(X(a), H - 36); g.stroke(); }
        const cur = a0 + ((st.t * 12) % (a1 - a0)); g.strokeStyle = '#fde68a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(cur), 46); g.lineTo(X(cur), H - 36); g.stroke(); D.texto(g, String(Math.floor(cur)), X(cur), 40, '#fde68a', 11, 'center');
        let perto = null;
        EVENTOS.forEach((e, i) => { if (st.filtro !== 'todos' && st.filtro !== e[1]) return; const y = 70 + lin.indexOf(e[1]) * (H - 120) / 4, x = X(e[0]), on = Math.abs(cur - e[0]) < 4; g.fillStyle = COR[e[1]]; g.beginPath(); g.arc(x, y, on ? 7 : 4.5, 0, TAU); g.fill(); if (on) perto = e; if (on || i % 3 === 0) D.texto(g, e[2], x, y + 16 + (i % 2) * 11, on ? '#fff' : '#94a3b8', on ? 12 : 9.5, 'center'); });
        if (perto) { g.fillStyle = 'rgba(15,23,42,.92)'; g.fillRect(20, H - 64, W - 40, 26); D.texto(g, perto[0] + ' · ' + perto[2] + ' — ' + perto[3], W / 2, H - 51, '#fde68a', 12, 'center'); }
      },
      texto: (st) => '<h4>Problema → decisão → resultado</h4><p>Cada aeronave do catálogo traz a sua <b>ficha</b> (painel de propriedades). A linha do tempo junta as quatro famílias:</p>'
        + EVENTOS.filter((e) => st.filtro === 'todos' || st.filtro === e[1]).map((e) => '<p><b>' + e[0] + ' — ' + e[2] + '</b>: ' + e[3] + '</p>').join('')
        + '<h4>O que se repete</h4><p>1) <b>Subir</b> (empuxo de Arquimedes ou sustentação da asa); 2) <b>ter potência leve</b> (vapor → gasolina → turbina); 3) <b>controlar</b> (leme, torção das asas, ailerons, cíclico); 4) <b>sobreviver</b> (fadiga do metal, hidrogênio, estol). Quase todo avanço resolveu um desses quatro.</p>' };
  }
  /* ─────────────── sustentação ─────────────── */
  const PART = []; for (let i = 0; i < 160; i++) PART.push({ x: Math.random(), y: Math.random() });
  function cl(aDeg) { const a = aDeg * Math.PI / 180, crit = 15; return aDeg <= crit ? 2 * Math.PI * (a + 0.035) : Math.max(0.6, 2 * Math.PI * (crit * Math.PI / 180 + 0.035) - (aDeg - crit) * 0.09); }
  function abaSustentacao() {
    return { k: 'sustentacao', rot: '🪽 Sustentação', ctl: [{ k: 'alfa', rot: 'Ângulo de ataque', min: -4, max: 22, step: 0.5, fmt: (v) => fmt(v, 1) + '°', texto: true }, { k: 'vel', rot: 'Velocidade', min: 10, max: 260, step: 5, fmt: (v) => v + ' km/h', texto: true }, { k: 'area', rot: 'Área da asa', min: 5, max: 125, step: 1, fmt: (v) => v + ' m²', texto: true }],
      desenhar(g, W, H, st, dt) {
        const D = EL().D, cx = W * 0.45, cy = H * 0.48, c = Math.min(W * 0.5, 360), a = -st.alfa * Math.PI / 180, estol = st.alfa > 15;
        g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = '#cbd5e1'; g.beginPath();
        for (let i = 0; i <= 40; i++) { const x = i / 40, t = 0.12 * 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4), cam = 0.04 * (x < 0.4 ? (2 * 0.4 * x - x * x) / 0.16 : ((1 - 0.8) + 2 * 0.4 * x - x * x) / 0.36); const px = (x - 0.3) * c, py = -(cam + t) * c; i ? g.lineTo(px, py) : g.moveTo(px, py); }
        for (let i = 40; i >= 0; i--) { const x = i / 40, t = 0.12 * 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4), cam = 0.04 * (x < 0.4 ? (2 * 0.4 * x - x * x) / 0.16 : ((1 - 0.8) + 2 * 0.4 * x - x * x) / 0.36); g.lineTo((x - 0.3) * c, -(cam - t) * c); }
        g.fill(); g.restore();
        const v = st.vel / 3.6, k = (cl(st.alfa)), sp = 0.12 + st.vel / 900;
        PART.forEach((p) => {
          p.x += sp * dt * (1 + (p.y < 0.5 ? 0.35 * k * (1 - Math.abs(p.y - 0.42) * 2) : -0.15 * k * (1 - Math.abs(p.y - 0.55) * 2))); if (p.x > 1) { p.x = 0; p.y = Math.random(); }
          const X = p.x * W, Y0 = p.y * H, d = (X - cx) / c, bump = Math.exp(-d * d * 6) * (p.y < 0.5 ? -1 : 1) * 30 * (1 - Math.min(1, Math.abs(p.y - 0.5) * 2.4)) - Math.max(0, d) * st.alfa * (p.y < 0.5 ? 1.2 : 0.7);
          let Y = Y0 + bump; if (estol && p.y < 0.5 && d > -0.1 && d < 1.3 && Math.abs(p.y - 0.45) < 0.12) Y += Math.sin(st.t * 9 + p.x * 40) * 14 * Math.min(1, (st.alfa - 15) / 4);
          g.fillStyle = p.y < 0.5 ? (estol && d > 0 && d < 1.3 && Math.abs(p.y - 0.45) < 0.12 ? '#f87171' : '#7dd3fc') : '#93c5fd'; g.fillRect(X, Y, 3, 1.5);
        });
        const L = 0.5 * 1.225 * v * v * st.area * k; D.seta(g, cx, cy, cx, cy - Math.min(H * 0.38, 20 + L / 2500), estol ? '#f87171' : '#4ade80', 4); D.texto(g, 'Sustentação ' + fmt(L / 9.81, 0) + ' kgf', cx + 10, cy - Math.min(H * 0.38, 20 + L / 2500) - 4, estol ? '#f87171' : '#4ade80', 13);
        D.texto(g, 'CL = ' + fmt(k, 2) + (estol ? '   ⚠ ESTOL: o ar descola do extradorso' : ''), 20, H - 22, estol ? '#f87171' : '#e2e8f0', 13);
      },
      texto: (st) => { const v = st.vel / 3.6, L = 0.5 * 1.225 * v * v * st.area * cl(st.alfa); return '<h4>L = ½ · ρ · v² · S · C<sub>L</sub></h4><p>ρ = 1,225 kg/m³ (ar ao nível do mar), v = ' + fmt(v, 1) + ' m/s, S = ' + st.area + ' m², C<sub>L</sub> = ' + fmt(cl(st.alfa), 2) + ' → <b>' + fmt(L / 9.81, 0) + ' kgf</b>.</p>'
        + '<p>A asa desvia o ar para baixo (3ª lei de Newton) e, pela curvatura e pelo ângulo, o ar de cima anda mais rápido e com pressão menor (Bernoulli) — são duas formas de contar a mesma coisa.</p>'
        + '<p><b>Dobrar a velocidade quadruplica a sustentação.</b> Por isso o 14-bis (~40 km/h) precisava de asas enormes para o peso, e um jato pousa com flaps (aumentam a curvatura e a área) para voar devagar.</p>'
        + '<p><b>Estol</b>: passando de ~15°, o ar não consegue acompanhar o extradorso, descola e vira turbulência: a sustentação CAI de repente. Lilienthal morreu num estol (1896); os Wright mediram perfis no túnel de vento para saber até onde ir.</p>'; } };
  }
  /* ─────────────── três eixos ─────────────── */
  function abaControle() {
    return { k: 'controle', rot: '🎮 Três eixos', ctl: [{ k: 'eixo', rot: 'Comando', tipo: 'select', ops: [['arfagem', 'Arfagem (profundor)'], ['rolagem', 'Rolagem (ailerons / torção)'], ['guinada', 'Guinada (leme)']] }, { k: 'metodo', rot: 'Rolagem por', tipo: 'select', ops: [['ailerons', 'ailerons (14-bis, Blériot…)'], ['torcao', 'torção das asas (Wright)']] }],
      desenhar(g, W, H, st) {
        const D = EL().D, a = Math.sin(st.t * 1.2) * 0.35, cx = W / 2, cy = H / 2, s = Math.min(W, H) / 380;
        g.save(); g.translate(cx, cy);
        if (st.eixo === 'arfagem') { D.texto(g, 'vista de lado — o profundor sobe, a cauda desce, o nariz SOBE', 0, -H * 0.42, '#94a3b8', 12, 'center'); g.rotate(-a * 0.5); g.fillStyle = '#cbd5e1'; g.beginPath(); g.ellipse(0, 0, 150 * s, 18 * s, 0, 0, TAU); g.fill(); g.fillRect(-20 * s, -3 * s, 70 * s, 6 * s); g.save(); g.translate(-150 * s, 0); g.fillRect(-10 * s, -45 * s, 30 * s, 45 * s); g.translate(-8 * s, 4 * s); g.rotate(-a); g.fillStyle = '#fbbf24'; g.fillRect(-30 * s, -2 * s, 30 * s, 4 * s); g.restore(); D.seta(g, -170 * s, 20 * s, -170 * s, (20 + a * 80) * s, '#f87171', 2); }
        else if (st.eixo === 'guinada') { D.texto(g, 'vista de cima — o leme desvia o ar da cauda, o nariz VIRA', 0, -H * 0.42, '#94a3b8', 12, 'center'); g.rotate(a * 0.4); g.fillStyle = '#cbd5e1'; g.beginPath(); g.ellipse(0, 0, 14 * s, 150 * s, 0, 0, TAU); g.fill(); g.fillRect(-170 * s, -30 * s, 340 * s, 40 * s); g.fillRect(-55 * s, 115 * s, 110 * s, 20 * s); g.save(); g.translate(0, 150 * s); g.rotate(a); g.fillStyle = '#fbbf24'; g.fillRect(-3 * s, 0, 6 * s, 36 * s); g.restore(); }
        else { D.texto(g, 'vista de frente — ' + (st.metodo === 'torcao' ? 'a ponta da asa é TORCIDA (mais ângulo de um lado)' : 'um aileron sobe, o outro desce'), 0, -H * 0.42, '#94a3b8', 12, 'center'); g.rotate(a * 0.5); g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(0, 0, 18 * s, 0, TAU); g.fill(); g.fillRect(-170 * s, -4 * s, 340 * s, 8 * s); g.fillRect(-3 * s, -45 * s, 6 * s, 30 * s);
          if (st.metodo === 'torcao') { [-1, 1].forEach((k) => { g.save(); g.translate(k * 150 * s, 0); g.rotate(k * a * 0.6); g.fillStyle = '#fbbf24'; g.fillRect(-25 * s, -6 * s, 50 * s, 12 * s); g.restore(); }); }
          else [-1, 1].forEach((k) => { g.fillStyle = '#fbbf24'; g.fillRect(k * 150 * s - 20 * s, (k * a * 30 - 3) * s, 40 * s, 6 * s); });
          D.seta(g, 150 * s, -10 * s, 150 * s, (-10 - a * 60) * s, '#4ade80', 2); D.seta(g, -150 * s, -10 * s, -150 * s, (-10 + a * 60) * s, '#4ade80', 2); }
        g.restore();
      },
      texto: (st) => '<h4>Por que controlar era o problema</h4><p>Nos anos 1890 já havia asas e motores; faltava <b>controle</b>. Um avião gira em três eixos: <b>arfagem</b> (nariz sobe/desce — profundor), <b>rolagem</b> (asas inclinam — ailerons) e <b>guinada</b> (nariz vira para os lados — leme).</p>'
        + '<p><b>Wright (1903)</b>: inspirados nas aves, <b>torciam a ponta das asas</b> com cabos (wing warping) e ligaram o leme à torção, porque inclinar a asa sozinho faz o nariz virar para o lado errado (guinada adversa).</p>'
        + '<p><b>Santos-Dumont (14-bis, nov/1906)</b> pôs <b>ailerons</b> octogonais entre as asas, comandados por um colete; <b>Blériot</b> e <b>Farman</b> difundiram superfícies articuladas — a torção não funciona em asas rígidas de metal, e os ailerons venceram.</p>'
        + '<p>O 14-bis e o Wright Flyer usavam <b>canard</b> (profundor na frente): sensível, difícil de pilotar. O Blériot XI fixou o arranjo "cauda atrás", mais estável.</p>' + (st.eixo === 'rolagem' ? '<p><i>Repare:</i> na rolagem, a asa que sobe tem mais sustentação e mais arrasto — por isso o leme é usado junto (curva coordenada).</p>' : '') };
  }
  /* ─────────────── propulsão ─────────────── */
  const AR = []; for (let i = 0; i < 220; i++) AR.push({ x: Math.random(), y: Math.random(), q: Math.random() });
  function abaPropulsao() {
    return { k: 'propulsao', rot: '🔥 Propulsão', ctl: [{ k: 'motor', rot: 'Motor', tipo: 'select', ops: [['helice', 'Pistão + hélice (1903–1950)'], ['turbojato', 'Turbojato (1939–1960)'], ['turbofan', 'Turbofan (1960– )']] }, { k: 'bypass', rot: 'Razão de bypass', min: 0.5, max: 12, step: 0.5, fmt: (v) => fmt(v, 1) + ':1', texto: true }],
      desenhar(g, W, H, st, dt) {
        const D = EL().D, cy = H / 2, x0 = W * 0.25, x1 = W * 0.78, R = H * 0.3, m = st.motor;
        if (m === 'helice') { g.fillStyle = '#475569'; g.fillRect(x0 + 60, cy - 30, 120, 60); D.texto(g, 'motor a pistão', x0 + 120, cy + 45, '#94a3b8', 11, 'center'); g.save(); g.translate(x0 + 50, cy); g.fillStyle = '#a16207'; const a = st.t * 30; for (let i = 0; i < 2; i++) { const yy = Math.cos(a + i * Math.PI) * R; g.fillRect(-4, Math.min(0, yy), 8, Math.abs(yy)); } g.restore(); }
        else { g.fillStyle = '#334155'; g.beginPath(); g.moveTo(x0, cy - R * (m === 'turbofan' ? 1 : 0.55)); g.lineTo(x1, cy - R * (m === 'turbofan' ? 0.8 : 0.45)); g.lineTo(x1, cy + R * (m === 'turbofan' ? 0.8 : 0.45)); g.lineTo(x0, cy + R * (m === 'turbofan' ? 1 : 0.55)); g.closePath(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
          g.fillStyle = '#64748b'; g.fillRect(x0 + 40, cy - R * 0.32, x1 - x0 - 80, R * 0.64); D.texto(g, 'núcleo: compressor → câmara → turbina', (x0 + x1) / 2, cy, '#e2e8f0', 11, 'center'); g.fillStyle = '#f97316'; g.fillRect(x0 + (x1 - x0) * 0.45, cy - R * 0.28, 24, R * 0.56);
          if (m === 'turbofan') { g.fillStyle = '#94a3b8'; g.fillRect(x0 + 10, cy - R * 0.95, 8, R * 1.9); D.texto(g, 'fan', x0 + 14, cy - R - 10, '#94a3b8', 11, 'center'); } }
        const by = m === 'turbofan' ? st.bypass : 0;
        AR.forEach((p) => {
          const nucleo = m !== 'helice' && p.q < 1 / (1 + by) * (m === 'turbojato' ? 1 : 1); const vel = m === 'helice' ? 0.25 : nucleo ? (p.x > 0.45 ? 0.75 : 0.25) : 0.32 + 0.02 * by;
          p.x += vel * dt; if (p.x > 1) { p.x = 0; p.y = Math.random(); p.q = Math.random(); }
          const X = p.x * W; let Y = cy + (p.y - 0.5) * 2 * R * (m === 'turbojato' ? 0.45 : m === 'helice' ? 1 : (nucleo ? 0.3 : 0.95)); if (!nucleo && m === 'turbofan' && Math.abs(Y - cy) < R * 0.36) Y = cy + Math.sign(Y - cy || 1) * (R * 0.36 + Math.abs(Y - cy) * 0.6);
          g.fillStyle = nucleo && p.x > 0.45 ? '#fb923c' : '#7dd3fc'; g.fillRect(X, Y, nucleo && p.x > 0.45 ? 5 : 3, 1.6);
        });
        const ef = m === 'helice' ? 'boa até ~500 km/h; depois as pontas da hélice chegam perto do som' : m === 'turbojato' ? 'jato muito rápido e quente: ótimo a Mach 2, ruidoso e gastão abaixo disso' : 'muito ar devagar por fora do núcleo: mais eficiente e silencioso a 800–900 km/h';
        D.texto(g, ef, W / 2, H - 20, '#fde68a', 12, 'center');
      },
      texto: (st) => '<h4>Empurrar o ar para trás</h4><p>Todo motor de avião faz o mesmo: joga ar para trás e é empurrado para frente. A diferença é <b>quanto ar</b> e <b>a que velocidade</b>. Empurrar MUITO ar devagar gasta menos energia que POUCO ar muito rápido.</p>'
        + '<p><b>Pistão + hélice</b>: o Wright de 12 hp, o Antoinette de 50 cv do 14-bis, o Anzani de 25 cv do Blériot. O problema era a relação potência/peso — o motor a vapor de Giffard (3 cv) era pesado demais.</p>'
        + '<p><b>Turbojato</b> (von Ohain e Whittle, 1937–1939): o ar é comprimido, queima com querosene e sai em jato pela turbina. Permitiu voar alto e rápido (707, Concorde com pós-combustor), mas bebe muito e faz muito barulho.</p>'
        + '<p><b>Turbofan</b>: um ventilador grande na frente (fan) manda a maior parte do ar POR FORA do núcleo. Razão de bypass ' + fmt(st.bypass, 1) + ':1 = para cada kg que passa no núcleo, ' + fmt(st.bypass, 1) + ' kg passam por fora. Os mais novos chegam a ~11:1 — por isso os motores ficaram tão grandes e o trem de pouso mais alto.</p>'
        + '<p><b>Jatinhos</b>: motores pequenos na cauda (Learjet) deixam a asa limpa; o jato "Garça GJ-5" (marca fictícia do app) os pôs <b>sobre a asa</b> num ponto que reduz o arrasto.</p>' };
  }
  /* ─────────────── rotor ─────────────── */
  function abaRotor() {
    return { k: 'rotor', rot: '🚁 Rotor', ctl: [{ k: 'coletivo', rot: 'Coletivo', min: 0, max: 1, step: 0.01, fmt: (v) => Math.round(v * 100) + ' %', texto: true }, { k: 'ciclico', rot: 'Cíclico (frente)', min: -1, max: 1, step: 0.01, fmt: (v) => Math.round(v * 100) + ' %' }, { k: 'antitorque', rot: 'Antitorque', tipo: 'select', ops: [['cauda', 'rotor de cauda'], ['fenestron', 'fenestron'], ['tandem', 'tandem (2 rotores)'], ['nenhum', 'nenhum (veja o que acontece)']] }, { k: 'autorrot', rot: 'Motor parado (autorrotação)', tipo: 'check' }],
      desenhar(g, W, H, st, dt) {
        const D = EL().D, cy = H * 0.55, cx = W * 0.45, s = Math.min(W, H) / 420;
        st._y = st._y == null ? 0 : st._y; st._rot = (st._rot || 0); const sub = st.autorrot ? -0.25 + st.coletivo * -0.1 : (st.coletivo - 0.55) * 0.8; st._y = Math.max(-60, Math.min(60, st._y + sub * dt * 40)); if (st._y <= -60 || st._y >= 60) st._y *= 0.98;
        if (st.antitorque === 'nenhum' && !st.autorrot) st._rot += dt * (0.6 + st.coletivo * 2.2); else st._rot *= Math.pow(0.2, dt);
        const y = cy - st._y * s * 2, tilt = st.ciclico * 0.18;
        g.fillStyle = '#334155'; g.fillRect(0, H - 30, W, 30);
        g.save(); g.translate(cx, y); g.scale(Math.cos(st._rot), 1);
        g.fillStyle = '#cbd5e1'; g.beginPath(); g.ellipse(0, 0, 70 * s, 34 * s, 0, 0, TAU); g.fill(); g.fillRect(40 * s, -8 * s, 150 * s, 12 * s); g.fillRect(-6 * s, -60 * s, 12 * s, 30 * s);
        if (st.antitorque === 'tandem') { g.fillRect(-10 * s, -60 * s, 200 * s, 12 * s); }
        if (st.antitorque === 'cauda' || st.antitorque === 'fenestron') { g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.beginPath(); g.arc(190 * s, -4 * s, (st.antitorque === 'fenestron' ? 14 : 26) * s, 0, TAU); g.stroke(); }
        const disco = (dx) => { g.save(); g.translate(dx, -62 * s); g.rotate(tilt); g.strokeStyle = '#7dd3fc'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 150 * s, 10 * s, 0, 0, TAU); g.stroke(); const pa = st.t * 18; g.fillStyle = '#e2e8f0'; g.fillRect(Math.cos(pa) * 150 * s - 3, -2, 6, 4); g.fillRect(-Math.cos(pa) * 150 * s - 3, -2, 6, 4);
          const tr = (st.autorrot ? -0.5 : st.coletivo) * 70 * s; D.seta(g, 0, -12 * s, 0, -12 * s - tr, st.autorrot ? '#fbbf24' : '#4ade80', 3); g.restore(); };
        disco(0); if (st.antitorque === 'tandem') disco(190 * s);
        g.restore();
        if (st.autorrot) for (let i = 0; i < 18; i++) { const xx = cx - 140 * s + i * 16 * s, yy = y - 20 * s - ((st.t * 120 + i * 13) % (90 * s)); g.fillStyle = '#fbbf24'; g.fillRect(xx, yy, 2, 6); }
        D.texto(g, st.antitorque === 'nenhum' && !st.autorrot ? '⚠ sem antitorque, a fuselagem gira ao contrário do rotor' : st.autorrot ? 'autorrotação: o ar SOBE pelo rotor e o mantém girando — dá para pousar sem motor' : st.ciclico > 0.2 ? 'o disco inclina para frente: parte do empuxo empurra para frente' : 'coletivo maior = mais ângulo em TODAS as pás = mais empuxo', W / 2, 24, '#fde68a', 12, 'center');
      },
      texto: (st) => '<h4>Por que o helicóptero demorou</h4><p>Um rotor é uma asa que gira: sustenta parado no ar. Mas há três problemas que levaram de 1907 (Cornu) a 1939 (Sikorsky):</p>'
        + '<p><b>1. Torque</b>: o motor gira o rotor e a fuselagem quer girar ao contrário (escolha "nenhum" no antitorque). Soluções: <b>rotor de cauda</b> (VS-300, Bell 47, UH-1), <b>fenestron</b> (duto com pás de espaçamento desigual, mais seguro e silencioso), <b>tandem</b> (CH-47 — um rotor anula o outro) ou rotores coaxiais.</p>'
        + '<p><b>2. Dissimetria de sustentação</b>: indo para frente, a pá que avança enfrenta mais vento que a que recua — o helicóptero tombaria. La Cierva (autogiro, 1923) resolveu com <b>pás articuladas</b> que sobem e descem (batimento); os rotores modernos fazem isso com pás de composto que flexionam.</p>'
        + '<p><b>3. Controle</b>: o <b>coletivo</b> muda o ângulo de todas as pás juntas (sobe/desce); o <b>cíclico</b> muda o ângulo de cada pá ao longo da volta, inclinando o disco (frente, trás, lados).</p>'
        + '<p><b>Autorrotação</b>: sem motor, abaixando o coletivo, o ar que sobe pelo rotor o mantém girando — no fim, puxa-se o coletivo para amortecer o pouso. É por isso que motor parado não é queda livre.</p>'
        + '<p><b>Turboeixo</b> (UH-1, 1956): turbina leve e potente; o Bell 47 usava motor a pistão e uma <b>barra estabilizadora</b> giroscópica.</p>' };
  }
  /* ─────────────── flutuação ─────────────── */
  const GAS = { quente: ['Ar quente (100 °C)', 0.946], hidrogenio: ['Hidrogênio', 0.0899], helio: ['Hélio', 0.1786] };
  function abaFlutuacao() {
    return { k: 'flutuacao', rot: '🎈 Flutuação', ctl: [{ k: 'gas', rot: 'Gás', tipo: 'select', ops: [['quente', 'ar quente (Montgolfier)'], ['hidrogenio', 'hidrogênio (Giffard, Zeppelin)'], ['helio', 'hélio (blimp, NT)']] }, { k: 'volume', rot: 'Volume do envelope', min: 500, max: 200000, step: 500, fmt: (v) => fmt(v, 0) + ' m³', texto: true }, { k: 'peso', rot: 'Peso (estrutura + carga)', min: 100, max: 200000, step: 100, fmt: (v) => fmt(v, 0) + ' kg', texto: true }],
      desenhar(g, W, H, st, dt) {
        const D = EL().D, rho = GAS[st.gas][1], emp = (1.225 - rho) * st.volume, sobra = emp - st.peso; st._h = Math.max(0, Math.min(1, (st._h || 0) + Math.sign(sobra) * dt * 0.12 * Math.min(1, Math.abs(sobra) / (st.peso + 1) * 4)));
        const r = 30 + Math.cbrt(st.volume) * 1.6, y = H - 50 - r - st._h * (H - 120 - 2 * r);
        g.fillStyle = '#14532d'; g.fillRect(0, H - 30, W, 30);
        g.fillStyle = st.gas === 'hidrogenio' ? '#fca5a5' : st.gas === 'helio' ? '#bae6fd' : '#fdba74'; g.beginPath(); g.ellipse(W / 2, y, r * (st.gas === 'quente' ? 1 : 1.9), r, 0, 0, TAU); g.fill();
        g.fillStyle = '#78350f'; g.fillRect(W / 2 - 14, y + r + 8, 28, 16); g.strokeStyle = '#94a3b8'; g.beginPath(); g.moveTo(W / 2 - 12, y + r + 8); g.lineTo(W / 2 - r * 0.5, y + r * 0.7); g.moveTo(W / 2 + 12, y + r + 8); g.lineTo(W / 2 + r * 0.5, y + r * 0.7); g.stroke();
        D.seta(g, W / 2 + r * 2.1, y, W / 2 + r * 2.1, y - 40, '#4ade80', 3); D.texto(g, 'empuxo ' + fmt(emp, 0) + ' kgf', W / 2 + r * 2.1 + 8, y - 30, '#4ade80', 12);
        D.seta(g, W / 2 + r * 2.1, y + 20, W / 2 + r * 2.1, y + 60, '#f87171', 3); D.texto(g, 'peso ' + fmt(st.peso, 0) + ' kgf', W / 2 + r * 2.1 + 8, y + 50, '#f87171', 12);
        D.texto(g, sobra >= 0 ? 'SOBE — sobram ' + fmt(sobra, 0) + ' kg' : 'NÃO SOBE — faltam ' + fmt(-sobra, 0) + ' kg', W / 2, 24, sobra >= 0 ? '#4ade80' : '#f87171', 14, 'center');
      },
      texto: (st) => { const rho = GAS[st.gas][1], k = 1.225 - rho; return '<h4>Arquimedes: o ar empurra para cima</h4><p>Um corpo mergulhado no ar recebe um empuxo igual ao peso do ar que ele desloca. 1 m³ de ar pesa ~1,225 kg; com ' + GAS[st.gas][0].toLowerCase() + ' (' + fmt(rho, 3).replace('.', ',') + ' kg/m³) cada m³ levanta <b>' + fmt(k, 3) + ' kg</b>.</p>'
        + '<p><b>Ar quente</b> (Montgolfier, 1783) levanta só ~0,28 kg/m³ — por isso os balões de ar quente são enormes. <b>Hidrogênio</b> levanta ~1,14 kg/m³, mas QUEIMA: o incêndio do Zeppelin em 1937 matou 36 pessoas. <b>Hélio</b> levanta ~1,05 kg/m³ (8 % a menos) e não queima — é o gás dos dirigíveis de hoje.</p>'
        + '<p><b>Dirigir</b>: Giffard (1852) pôs motor e leme num envelope alongado; Santos-Dumont (1901) usou motor a gasolina e um <b>balonete de ar</b> para manter a forma; os Zeppelin rígidos usaram esqueleto de duralumínio; os semirrígidos modernos (como o fictício "Nimbo SR-97"), uma treliça de carbono e hélices vetoráveis.</p>'
        + '<p>Um Zeppelin de 200 000 m³ com hidrogênio levantava ~230 t brutas — mas a estrutura, os motores e o combustível consumiam a maior parte.</p>'; } };
  }
  /* ─────────────── problemas e soluções ─────────────── */
  function abaProblemas() {
    return { k: 'problemas', rot: '⚠️ Problemas', ctl: [{ k: 'caso', rot: 'Caso', tipo: 'select', ops: [['fadiga', 'Fadiga do metal (Comet, 1954)'], ['som', 'Barreira do som (1947)'], ['tcauda', 'Cauda em T e estol profundo'], ['solo', 'Ressonância de solo (helicóptero)']] }],
      desenhar(g, W, H, st) {
        const D = EL().D, c = st.caso;
        if (c === 'fadiga') { const ciclo = (Math.sin(st.t * 2) + 1) / 2; [[W * 0.28, 'quadrada'], [W * 0.72, 'redonda']].forEach(([cx, f]) => { const s = Math.min(W * 0.18, H * 0.3); for (let i = 0; i < 26; i++) for (let j = 0; j < 18; j++) { const x = cx - s * 1.3 + i * s * 0.1, y = H / 2 - s * 0.9 + j * s * 0.1, dx = (x - cx) / s, dy = (y - H / 2) / s; let tens; if (f === 'quadrada') { const qx = Math.abs(Math.abs(dx) - 0.4), qy = Math.abs(Math.abs(dy) - 0.4); tens = Math.abs(dx) < 0.4 && Math.abs(dy) < 0.4 ? -1 : 0.25 + 1.5 * Math.exp(-(qx * qx + qy * qy) * 60); } else { const r = Math.hypot(dx, dy); tens = r < 0.42 ? -1 : 0.25 + 0.55 * Math.exp(-(r - 0.42) * 10) * Math.abs(dy) / (r || 1); } if (tens < 0) continue; const v = Math.min(1, tens * ciclo); g.fillStyle = 'hsl(' + (220 - v * 220) + ',85%,' + (35 + v * 25) + '%)'; g.fillRect(x, y, s * 0.1 + 1, s * 0.1 + 1); } D.texto(g, 'janela ' + f, cx, H / 2 + s, '#e2e8f0', 13, 'center'); }); D.texto(g, 'tensão ao pressurizar (vermelho = alta): os CANTOS concentram a tensão e trincam a cada voo', W / 2, 24, '#fde68a', 12, 'center'); return; }
        if (c === 'som') { const M = 0.6 + 0.8 * ((st.t * 0.12) % 1), x = W * 0.6; for (let i = 0; i < 14; i++) { const t0 = i * 0.35, r = ((st.t - t0) % 5 + 5) % 5 * 40; const px = x - ((st.t - t0) % 5 + 5) % 5 * 40 * M; g.strokeStyle = 'rgba(125,211,252,' + Math.max(0, 0.8 - r / 260) + ')'; g.beginPath(); g.arc(px, H / 2, r, 0, TAU); g.stroke(); } g.fillStyle = '#e2e8f0'; g.beginPath(); g.moveTo(x + 20, H / 2); g.lineTo(x - 20, H / 2 - 6); g.lineTo(x - 20, H / 2 + 6); g.fill(); D.texto(g, 'Mach ' + fmt(M, 2) + (M >= 1 ? ' — as ondas se acumulam num CONE de choque (estrondo sônico)' : ' — as ondas vão à frente do avião'), W / 2, 24, M >= 1 ? '#f87171' : '#fde68a', 12, 'center'); return; }
        if (c === 'tcauda') { const a = Math.min(1, (st.t * 0.15) % 1.3); g.save(); g.translate(W / 2, H / 2); g.rotate(-a * 0.5); g.fillStyle = '#cbd5e1'; g.fillRect(-160, -10, 320, 20); g.fillRect(-40, -4, 90, 8); g.fillRect(-170, -60, 20, 50); g.fillStyle = '#fbbf24'; g.fillRect(-190, -66, 50, 6); g.restore(); g.fillStyle = 'rgba(248,113,113,.35)'; g.beginPath(); g.ellipse(W / 2 - 120, H / 2 - 20 - a * 60, 90, 22 + a * 30, -a * 0.5, 0, TAU); g.fill(); D.texto(g, a > 0.6 ? 'ESTOL PROFUNDO: a esteira turbulenta da asa cobre o profundor da cauda em T' : 'ângulo de ataque aumentando…', W / 2, 24, a > 0.6 ? '#f87171' : '#fde68a', 12, 'center'); return; }
        const t = st.t, amp = Math.min(30, (t % 8) * 4); g.fillStyle = '#334155'; g.fillRect(0, H - 40, W, 40); g.save(); g.translate(W / 2 + Math.sin(t * 9) * amp, H - 90); g.rotate(Math.sin(t * 9) * amp * 0.004); g.fillStyle = '#cbd5e1'; g.beginPath(); g.ellipse(0, 0, 80, 34, 0, 0, TAU); g.fill(); g.fillRect(-4, -80, 8, 48); g.fillRect(-160, -84, 320, 5); g.restore(); D.texto(g, 'o centro de massa do rotor sai do eixo e "conversa" com os amortecedores do trem: a oscilação cresce', W / 2, 24, '#fde68a', 12, 'center');
      },
      texto: (st) => ({
        fadiga: '<h4>Comet (1952–1954): a fadiga do metal</h4><p>O primeiro jato de passageiros voava alto, com a cabine pressurizada: a cada voo a fuselagem "infla" e "desinfla". Nos cantos das janelas e de uma antena quase quadradas a tensão se concentrava; trincas microscópicas cresceram voo a voo até a fuselagem romper no ar (1954).</p><p><b>Solução</b>: janelas e aberturas <b>arredondadas</b>, chapas mais espessas, testes de fadiga em tanques de água com milhares de ciclos e a filosofia <b>fail-safe</b> (uma trinca não pode derrubar o avião: outra peça segura). O Boeing 707 já nasceu assim.</p>',
        som: '<h4>A barreira do som</h4><p>Perto de Mach 1 o ar não tem tempo de "avisar" à frente: formam-se ondas de choque na asa, o arrasto explode e os comandos (profundor) perdem efeito — vários pilotos morreram em mergulhos.</p><p><b>Soluções</b>: o Bell X-1 (1947) com estabilizador horizontal <b>todo móvel</b>; asas <b>enflechadas</b> (707) e <b>delta</b> (Concorde); a regra das áreas (fuselagem "cintura de vespa"). O Concorde voava a Mach 2,04, mas o estrondo sônico proibiu os voos supersônicos sobre terra.</p>',
        tcauda: '<h4>Cauda em T e estol profundo</h4><p>Pôr o estabilizador no alto da deriva (Learjet, jatos com motores na cauda) tira o profundor da esteira dos motores. Mas, num estol com nariz muito alto, a esteira turbulenta da ASA pode cobrir o profundor: o avião fica "preso" no estol (deep stall), sem comando para baixar o nariz.</p><p><b>Solução</b>: avisos e o <b>stick shaker</b> (o manche vibra) e o <b>stick pusher</b> (empurra o manche sozinho) antes de chegar lá; testes de voo cuidadosos.</p>',
        solo: '<h4>Ressonância de solo</h4><p>Com rotor articulado, se as pás se atrasam umas em relação às outras, o centro de massa do rotor sai do eixo. No chão, essa vibração pode entrar em ressonância com o balanço do trem de pouso e destruir o helicóptero em segundos.</p><p><b>Solução</b>: amortecedores nas articulações das pás (avanço/recuo) e no trem; esquis com rigidez escolhida; procedimento: decolar ou reduzir o rotor imediatamente.</p>',
      }[st.caso]) };
  }

  const ROTEIRO = [
    { aba: 'historia', st: { filtro: 'todos' }, txt: 'Desde 1783 o problema foi o mesmo em quatro partes: subir, ter potência leve, controlar e sobreviver.' },
    { aba: 'flutuacao', st: { gas: 'quente', volume: 2200, peso: 450 }, txt: 'Os Montgolfier subiram com ar quente: cada metro cúbico levanta pouco, por isso o balão é enorme.' },
    { aba: 'flutuacao', st: { gas: 'hidrogenio', volume: 2200, peso: 450 }, txt: 'Com hidrogênio o mesmo envelope levanta quatro vezes mais — mas ele queima.' },
    { aba: 'sustentacao', st: { alfa: 6, vel: 40, area: 52 }, txt: 'A asa sustenta desviando o ar para baixo. A 40 km/h, como o 14-bis, é preciso muita área.' },
    { aba: 'sustentacao', st: { alfa: 18, vel: 40, area: 52 }, txt: 'Passando de uns quinze graus, o ar descola: é o estol. Foi assim que Lilienthal caiu.' },
    { aba: 'controle', st: { eixo: 'rolagem', metodo: 'torcao' }, txt: 'Os Wright controlaram a rolagem torcendo as asas. Os ailerons venceram depois.' },
    { aba: 'propulsao', st: { motor: 'turbofan', bypass: 11 }, txt: 'Os turbofans modernos empurram muito ar devagar por fora do núcleo: menos combustível e menos ruído.' },
    { aba: 'rotor', st: { coletivo: 0.6, ciclico: 0, antitorque: 'nenhum', autorrot: false }, txt: 'Num helicóptero sem antitorque, a fuselagem gira ao contrário do rotor.' },
    { aba: 'rotor', st: { coletivo: 0.2, ciclico: 0, antitorque: 'cauda', autorrot: true }, txt: 'Com o motor parado, o ar que sobe mantém o rotor girando: é a autorrotação.' },
    { aba: 'problemas', st: { caso: 'fadiga' }, txt: 'Os cantos das janelas quadradas do Comet concentravam tensão. Desde então, janelas redondas.' },
  ];
  function def(opc) {
    return { titulo: 'Aeronaves — balões, dirigíveis, aviões, jatinhos e helicópteros', icone: '✈️',
      st: { filtro: (opc && TIPO_FILTRO[opc.tipo]) || 'todos', alfa: 6, vel: 120, area: 30, eixo: 'rolagem', metodo: 'ailerons', motor: 'turbofan', bypass: 8, coletivo: 0.6, ciclico: 0, antitorque: 'cauda', autorrot: false, gas: 'helio', volume: 8000, peso: 6000, caso: 'fadiga' },
      abas: [abaHistoria(), abaSustentacao(), abaControle(), abaPropulsao(), abaRotor(), abaFlutuacao(), abaProblemas()], roteiro: ROTEIRO };
  }
  function abrir(opc) { opc = opc || {}; if (!EL()) return null; return EL().abrir(def(opc), { aba: opc.aba || 'historia', roteiro: opc.roteiro }); }
  function registrar() {
    if (!EL()) return false;
    [['aviao', 'historia'], ['aviao-jatinho', 'propulsao'], ['dirigivel', 'flutuacao'], ['helicoptero', 'rotor']].forEach(([t, aba]) => EL().registrar(t, '🔬 Modo estudo — aeronaves (história, sustentação, controle, motores, rotor, flutuação)', () => abrir({ tipo: t, aba })));
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 100) setTimeout(() => tentar(n + 1), 400); })(0);
  window.AeronavesEstudo360 = { abrir, def, EVENTOS, cl };
})();
