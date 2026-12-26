/* =====================================================================================================================
 * js/objetos/placa-fabricacao-estudo.js — [323ª rodada, 02/11/2026] MODO ESTUDO: COMO SE FAZ UMA PLACA DE CIRCUITO (window.PlacaFabricacao)
 *
 * Pedido verbatim: "Sobre o objeto placa de circuito, deve ter um modo estudo do processo de fabricação, esquemáticos 2D e 3D. Faça uma
 * pesquisa sobre o processo de fabricação, como é possível usar o percloreto de ferro (corrosão da parte que não será usada para conduzir, o
 * que fica entre uma trilha e outra) para fazer placas para projetos hobistas, a soldagem de componentes para evitar bolhas e evitar mau
 * contato, limpeza da superfície de cobre e ligação de circuito com baterias ou fontes."
 *
 * Abas (no alto; as opções de cada uma logo abaixo; a velocidade vale para todas; 2D e 3D):
 *   🏭 Na indústria — laminado (FR-1 fenolite / FR-4 fibra de vidro + cobre de 35 µm), furação CNC, metalização dos furos, fotorresiste e
 *      exposição UV, revelação, corrosão, remoção do resiste, máscara de solda, serigrafia, acabamento (HASL/ENIG) e teste elétrico; 3D: o
 *      corte das camadas.
 *   🧽 Limpeza do cobre — lixa fina/palha de aço, desengordurar (álcool isopropílico/acetona), o "teste da água" (filme contínuo = limpo).
 *   ✍️ Transferência — desenho espelhado na impressora a laser, papel brilhante, ferro de passar (3–5 min), água morna, retoque com caneta.
 *   🧪 Corrosão (percloreto de ferro) — o corte da placa: o FeCl₃ ataca só o cobre exposto (FeCl₃ + Cu → FeCl₂ + CuCl), o que fica sob o
 *      toner vira trilha; temperatura (25–50 °C), agitação, tempo, corrosão lateral ("undercut") se passar do ponto; 3D: a placa na bandeja,
 *      o cobre entre as trilhas sumindo.
 *   🔩 Furação e acabamento — brocas (0,8 / 1,0 / 1,2 mm), tirar o toner com acetona, estanhar, fluxo.
 *   🔥 Soldagem — o ferro aquece pad e terminal juntos, a solda entra pelo lado oposto à ponta, ~2–4 s; filete côncavo e brilhante. Defeitos:
 *      solda fria (opaca, bola, sem molhar), bolhas/vazios (fluxo/umidade presos, sujeira, calor de menos), ponte, pouca solda; 3D: a junta.
 *   🔋 Ligar o circuito — bateria ou fonte: polaridade, fusível, limite de corrente, diodo contra inversão, capacitor de desacoplamento e o
 *      resistor do LED calculado: R = (V − Vf) / I, com a corrente (elétrons) andando no circuito.
 * Pesquisa: assets/pesquisas/tv-tela-radio-placa-servidor-aparelhos.md. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (v, c) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: c == null ? 1 : c });
  const ABAS = [['industria', '🏭 Na indústria'], ['limpeza', '🧽 Limpeza do cobre'], ['transfer', '✍️ Transferência'], ['corrosao', '🧪 Corrosão (percloreto)'], ['furacao', '🔩 Furação e acabamento'], ['solda', '🔥 Soldagem'], ['ligar', '🔋 Ligar o circuito']];
  const TXT = {
    industria: '<h4>Como a indústria faz</h4><p>O ponto de partida é o <b>laminado</b>: uma placa isolante — <b>FR-1</b> (papel com resina fenólica, a "fenolite" marrom) ou <b>FR-4</b> (tecido de fibra de vidro com epóxi, esverdeado) — com uma folha de <b>cobre</b> colada, em geral de 35 µm (1 oz/ft²). Etapas (placa de dupla face): <b>1.</b> furação em CNC; <b>2.</b> metalização dos furos (cobre químico + eletrolítico: o furo vira um tubinho condutor ligando as faces); <b>3.</b> laminação do <b>fotorresiste</b> seco; <b>4.</b> exposição a <b>UV</b> através do fotolito (ou direto a laser) — a parte exposta endurece; <b>5.</b> revelação (o resto sai numa solução alcalina); <b>6.</b> <b>corrosão</b> do cobre exposto (cloreto cúprico ou amoniacal, em túnel com jatos); <b>7.</b> remoção do resiste; <b>8.</b> <b>máscara de solda</b> (a tinta verde — deixa só os pads expostos); <b>9.</b> <b>serigrafia</b> (as letras brancas); <b>10.</b> acabamento dos pads (<b>HASL</b> — estanho nivelado a ar quente — ou <b>ENIG</b> — níquel + ouro); <b>11.</b> teste elétrico (agulhas "flying probe") e recorte.</p>',
    limpeza: '<h4>Limpeza do cobre (a etapa que mais decide o resultado)</h4><p>O cobre novo vem com <b>óxido</b> e <b>gordura</b> (inclusive das mãos): o toner não gruda e o percloreto não ataca por igual. <b>1.</b> Lixe com lixa d\'água <b>400–600</b> (ou palha de aço fina) em movimentos circulares, até o cobre ficar rosado e fosco por igual; <b>2.</b> lave e desengordure com <b>álcool isopropílico</b> ou acetona num pano sem fiapos (ou detergente e água); <b>3.</b> <b>teste da água</b>: molhe a placa — se a água forma um filme contínuo, está limpa; se ela se junta em gotas, ainda há gordura; <b>4.</b> seque e <b>não toque mais no cobre</b> (segure pelas bordas). O mesmo vale antes de soldar: cobre oxidado não "molha" e dá solda fria.</p>',
    transfer: '<h4>Transferência térmica do desenho (toner)</h4><p>Imprima o desenho das trilhas <b>espelhado</b>, em escala 100 %, numa <b>impressora a laser</b> (o toner é um plástico que derrete), com o máximo de tinta, em papel brilhante (de revista ou fotográfico) ou papel de transferência. Prenda o papel virado para o cobre e passe o <b>ferro de passar</b> bem quente (sem vapor), com pressão, por <b>3 a 5 minutos</b> (ou 2–3 passadas numa plastificadora). Deixe esfriar, mergulhe em <b>água morna</b> por ~5 min e esfregue o papel até sair — o toner fica no cobre. Falhas: retoque com <b>caneta permanente</b> (ela também resiste ao percloreto). Alternativas: filme fotossensível (UV) ou desenhar à mão com a caneta.</p>',
    corrosao: '<h4>Corrosão com percloreto de ferro (FeCl₃)</h4><p>O percloreto <b>oxida o cobre</b> que está exposto e o dissolve: <b>FeCl₃ + Cu → FeCl₂ + CuCl</b> (e o CuCl continua reagindo: CuCl + FeCl₃ → CuCl₂ + FeCl₂). Onde há toner (ou tinta), o cobre fica protegido — vira <b>trilha</b>; <b>o que fica entre uma trilha e outra some</b>. Solução: ~<b>200–250 g por 500 ml</b> de água morna (ou já pronta). Aqueça em <b>banho-maria a 40–45 °C</b> (nunca acima de ~60 °C: solta vapores ácidos; nunca no micro-ondas) e <b>agite</b> a bandeja a cada 30–60 s (ou bolhas de uma bombinha de aquário): leva ~10–20 min a 40 °C e 25–40 min a 25 °C. Use bandeja de <b>plástico ou vidro</b> (nunca metal), luvas nitrílicas, óculos e ventilação. Tire a placa <b>assim que o cobre exposto acabar</b>: passando do ponto, o líquido começa a comer as trilhas pelas laterais, por baixo do toner (<b>corrosão lateral</b>). <b>Descarte</b>: nunca na pia — neutralize aos poucos com bicarbonato e descarte a borra como resíduo sólido, ou leve a quem recolhe; dá para reaproveitar a solução várias vezes.</p>',
    furacao: '<h4>Furação e acabamento</h4><p>Lave em água corrente e tire o toner com <b>acetona</b> (ou palha de aço). <b>Fure</b> do lado do cobre, com a broca reta (furadeira de bancada ou minirretífica a 10–15 mil rpm; brocas de metal duro): <b>0,8 mm</b> para circuitos integrados, <b>1,0 mm</b> para terminais comuns, <b>1,2–1,5 mm</b> para conectores e peças de potência. Opcional: <b>estanhar</b> as trilhas (estanho químico ou passando solda) — protege da oxidação e facilita a soldagem; ou um verniz/fluxo protetor.</p>',
    solda: '<h4>Soldagem sem bolhas e sem mau contato</h4><p><b>Limpo e quente.</b> Cobre e terminal limpos (sem óxido nem gordura) e a ponta do ferro estanhada e brilhante (esponja úmida ou palha de latão). Temperatura da ponta: ~<b>320–350 °C</b> para solda com chumbo (Sn63/Pb37 funde a 183 °C; 60/40 a 183–190 °C) e ~<b>350–380 °C</b> para sem chumbo (SAC305 funde a ~217–220 °C). <b>Técnica (2–4 s):</b> encoste a ponta no <b>pad e no terminal ao mesmo tempo</b>; depois de ~1 s, encoste o fio de solda <b>na junta, do lado oposto à ponta</b> (não na ponta) — a solda derrete pelo calor das peças e escorre envolvendo o terminal; tire o fio, depois o ferro; <b>não mexa</b> a peça até solidificar (~1–2 s). <b>Junta boa</b>: filete <b>côncavo</b> (em "vulcão"), liso e brilhante (a sem chumbo é mais fosca), molhando o pad todo, com ângulo de contato pequeno. <b>Defeitos</b>: <b>solda fria</b> (opaca, granulada, em bola, sem molhar — pouco calor ou peça mexida: mau contato intermitente); <b>bolhas/vazios</b> (fluxo e umidade presos — placa úmida, excesso de fluxo, sujeira, calor de menos para os gases saírem); <b>ponte</b> (solda demais ligando pads vizinhos); <b>pouca solda</b>. Corrija: fluxo novo, reaqueça até a solda fluir; o excesso sai com a malha dessoldadora.</p>',
    ligar: '<h4>Ligando o circuito na bateria ou na fonte</h4><p><b>Polaridade</b>: o "+" (vermelho) e o "−" (preto) certos — invertidos, LEDs não acendem e circuitos integrados e eletrolíticos podem queimar; um <b>diodo em série</b> (ou um MOSFET) protege contra a inversão. <b>Fusível</b> (ou resistor de proteção) logo na entrada. Na <b>fonte de bancada</b>, ajuste a tensão antes de ligar e use o <b>limite de corrente</b> baixo nos primeiros testes. Um <b>capacitor de desacoplamento</b> (100 nF cerâmico perto de cada CI + um eletrolítico na entrada) segura a tensão quando a corrente varia. <b>LED</b>: precisa de um resistor em série que limite a corrente: <b>R = (V − Vf) / I</b>; ex.: 9 V, LED vermelho (Vf ≈ 2 V) a 15 mA → R = 7 / 0,015 ≈ 467 Ω → use 470 Ω (potência V·I ≈ 0,1 W). Baterias: 9 V (~500 mAh), 2 × AA = 3 V (~2 000 mAh); a duração ≈ capacidade ÷ corrente.</p>',
  };
  /* ─────────── o desenho de exemplo (placa de 60 × 40 mm: pisca-pisca com 2 transistores) ─────────── */
  const W_MM = 60, H_MM = 40;
  const TRILHAS = [[[6, 8], [20, 8], [20, 16]], [[6, 32], [54, 32]], [[20, 16], [30, 16], [30, 24]], [[30, 24], [42, 24], [42, 12], [54, 12]], [[12, 20], [24, 20], [24, 28]], [[36, 20], [48, 20], [48, 28]], [[24, 28], [24, 32]], [[48, 28], [48, 32]], [[6, 8], [6, 20], [12, 20]]];
  const PADS = [[6, 8], [6, 32], [20, 16], [30, 24], [54, 12], [54, 32], [12, 20], [24, 28], [36, 20], [48, 28], [42, 24], [24, 20], [48, 20], [30, 16], [20, 8]];
  function desenharCobre(g, x0, y0, k, opc) {
    const o = opc || {};
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = o.cor || '#d97706'; g.fillStyle = o.cor || '#d97706'; g.lineWidth = Math.max(0.1, (o.larg || 1.6) * k);
    TRILHAS.forEach((t) => { g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(x0 + x * k, y0 + y * k) : g.moveTo(x0 + x * k, y0 + y * k))); g.stroke(); });
    PADS.forEach(([x, y]) => { g.beginPath(); g.arc(x0 + x * k, y0 + y * k, Math.max(0.1, (o.pad || 2.0) * k), 0, TAU); g.fill(); });
    if (o.furos) { g.fillStyle = o.furoCor || '#111'; PADS.forEach(([x, y]) => { g.beginPath(); g.arc(x0 + x * k, y0 + y * k, 0.5 * k, 0, TAU); g.fill(); }); }
  }
  /* ─────────── 2D por aba ─────────── */
  function quadro2D(g, W, H, st) {
    g.fillStyle = '#060b16'; g.fillRect(0, 0, W, H);
    const rot = (t, x, y, cor, tam, al) => { g.fillStyle = cor || '#e2e8f0'; g.font = (tam || 12) + 'px system-ui'; g.textAlign = al || 'center'; g.fillText(t, x, y); g.textAlign = 'left'; };
    const a = st.aba, t = st.t;
    if (a === 'industria') {
      const etapas = ['laminado + cobre', 'furação CNC', 'metalização dos furos', 'fotorresiste', 'exposição UV', 'revelação', 'corrosão', 'remove resiste', 'máscara verde', 'serigrafia', 'HASL / ENIG', 'teste elétrico'];
      const i = Math.floor(t / 1.4) % etapas.length;
      etapas.forEach((e, k) => { const x = 18 + (k % 6) * ((W - 36) / 6), y = 30 + Math.floor(k / 6) * 38; g.fillStyle = k === i ? '#854d0e' : '#1e293b'; g.fillRect(x, y, (W - 36) / 6 - 8, 28); g.strokeStyle = k === i ? '#facc15' : '#334155'; g.strokeRect(x, y, (W - 36) / 6 - 8, 28); rot((k + 1) + '. ' + e, x + ((W - 36) / 6 - 8) / 2, y + 18, '#e2e8f0', 11); });
      /* corte da placa na etapa atual */
      const cx = W / 2, yb = H - 70, L = W * 0.8, x0 = cx - L / 2;
      const camada = (y, h, cor, txt) => { g.fillStyle = cor; g.fillRect(x0, y, L, h); if (txt) rot(txt, x0 + L + 6, y + h / 2 + 4, '#94a3b8', 10.5, 'left'); };
      camada(yb - 60, 60, '#a3a35c', 'FR-4 (fibra de vidro + epóxi, 1,6 mm)');
      const cob = (y, txt) => { for (let s = 0; s < 10; s++) { const xs = x0 + s * L / 10, ehTrilha = s % 3 !== 1; if (i >= 6 && !ehTrilha) continue; g.fillStyle = '#d97706'; g.fillRect(xs, y, L / 10, 8); if (i >= 3 && i < 7 && (ehTrilha || i < 5)) { g.fillStyle = i === 4 && ehTrilha ? '#60a5fa' : '#1d4ed8'; g.fillRect(xs, y - (y < yb - 40 ? 6 : -8), L / 10, 6); } } if (txt) rot(txt, x0 - 6, y + 7, '#fdba74', 10.5, 'right'); };
      cob(yb - 68, 'cobre 35 µm'); cob(yb, 'cobre');
      if (i >= 1) for (let f = 0; f < 3; f++) { const xf = x0 + L * (0.2 + f * 0.3); g.fillStyle = '#060b16'; g.fillRect(xf - 5, yb - 68, 10, 76); if (i >= 2) { g.fillStyle = '#d97706'; g.fillRect(xf - 5, yb - 68, 2, 76); g.fillRect(xf + 3, yb - 68, 2, 76); } }
      if (i === 4) { g.strokeStyle = 'rgba(167,139,250,.8)'; for (let k = 0; k < 14; k++) { const xx = x0 + k * L / 14; g.beginPath(); g.moveTo(xx, yb - 140); g.lineTo(xx, yb - 80); g.stroke(); } rot('luz UV pelo fotolito', cx, yb - 146, '#c4b5fd'); }
      if (i === 6) { for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(56,189,248,.6)'; g.beginPath(); g.arc(x0 + ((k * 37 + t * 60) % L), yb - 90 + Math.sin(k + t * 3) * 6, 2, 0, TAU); g.fill(); } rot('jatos de cloreto cúprico', cx, yb - 104, '#7dd3fc'); }
      if (i >= 8) { g.fillStyle = 'rgba(22,101,52,.85)'; g.fillRect(x0, yb - 74, L, 6); g.fillRect(x0, yb + 8, L, 6); }
      if (i >= 9) rot('R1  C2  U1 (serigrafia)', cx, yb - 80, '#f8fafc', 11);
      if (i >= 10) { g.fillStyle = '#e5e7eb'; for (let f = 0; f < 3; f++) g.fillRect(x0 + L * (0.2 + f * 0.3) - 9, yb - 72, 18, 4); }
      rot('Etapa ' + (i + 1) + ': ' + etapas[i], cx, H - 14, '#fde68a', 13);
      return;
    }
    if (a === 'limpeza') {
      const k = Math.min((W - 80) / W_MM, (H - 120) / H_MM), x0 = 40, y0 = 40, p = (t % 12) / 12;
      g.fillStyle = '#7a5c3a'; g.fillRect(x0, y0, W_MM * k, H_MM * k);
      const lixado = Math.min(1, p * 2.2);
      g.fillStyle = '#9a6b3a'; g.fillRect(x0, y0, W_MM * k, H_MM * k);   /* oxidado */
      g.save(); g.beginPath(); g.rect(x0, y0, W_MM * k * lixado, H_MM * k); g.clip(); g.fillStyle = '#e8956a'; g.fillRect(x0, y0, W_MM * k, H_MM * k); g.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 80; i++) { g.beginPath(); g.arc(x0 + (i * 13) % (W_MM * k), y0 + (i * 29) % (H_MM * k), 6 + i % 7, 0, TAU); g.stroke(); } g.restore();
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(80,50,20,.35)'; g.beginPath(); g.ellipse(x0 + W_MM * k * (0.6 + 0.06 * i), y0 + H_MM * k * (0.3 + 0.1 * (i % 3)), 10, 7, 0.3, 0, TAU); g.fill(); }   /* gordura (impressões digitais) */
      if (p > 0.55) { const ok = p > 0.78; for (let i = 0; i < (ok ? 1 : 26); i++) { g.fillStyle = 'rgba(147,197,253,.55)'; if (ok) { g.fillRect(x0 + 4, y0 + 4, W_MM * k - 8, H_MM * k - 8); } else { g.beginPath(); g.arc(x0 + 20 + (i * 47) % (W_MM * k - 40), y0 + 20 + (i * 31) % (H_MM * k - 40), 5 + i % 4, 0, TAU); g.fill(); } } rot(ok ? '✔ água em filme contínuo: cobre limpo' : '✗ água em gotas: ainda tem gordura — desengordure', x0 + W_MM * k / 2, y0 + H_MM * k + 26, ok ? '#86efac' : '#fca5a5', 13); }
      rot(p < 0.5 ? '1. lixa 400–600 em círculos (o cobre fica rosado e fosco)' : p < 0.55 ? '2. álcool isopropílico / acetona' : '3. teste da água', W / 2, 24, '#fde68a', 13);
      return;
    }
    if (a === 'transfer') {
      const k = Math.min((W - 80) / W_MM, (H - 130) / H_MM), x0 = 40, y0 = 46, p = (t % 14) / 14;
      g.fillStyle = '#e8956a'; g.fillRect(x0, y0, W_MM * k, H_MM * k);
      if (p < 0.25) { g.fillStyle = '#f8fafc'; g.fillRect(x0 - 6, y0 - 6, W_MM * k + 12, H_MM * k + 12); g.save(); g.translate(x0 + W_MM * k, y0); g.scale(-1, 1); desenharCobre(g, 0, 0, k, { cor: '#111827' }); g.restore(); rot('1. impressão a laser ESPELHADA em papel brilhante', W / 2, 26, '#fde68a', 13); }
      else if (p < 0.6) { g.fillStyle = 'rgba(248,250,252,.92)'; g.fillRect(x0 - 6, y0 - 6, W_MM * k + 12, H_MM * k + 12); const fx = x0 + ((p - 0.25) / 0.35) * W_MM * k; g.fillStyle = '#94a3b8'; g.beginPath(); g.moveTo(fx - 40, y0 - 30); g.lineTo(fx + 50, y0 - 30); g.lineTo(fx + 30, y0 + 40); g.lineTo(fx - 50, y0 + 40); g.fill(); g.fillStyle = 'rgba(248,113,113,.35)'; g.fillRect(fx - 50, y0 - 6, 100, H_MM * k + 12); rot('2. ferro bem quente, com pressão, 3–5 min (o toner derrete e gruda no cobre)', W / 2, 26, '#fde68a', 13); }
      else { desenharCobre(g, x0, y0, k, { cor: '#111827' }); const sobra = Math.max(0, 1 - (p - 0.6) / 0.3); g.fillStyle = 'rgba(248,250,252,' + (0.9 * sobra) + ')'; g.fillRect(x0 - 6, y0 - 6, W_MM * k + 12, H_MM * k + 12); rot(p < 0.9 ? '3. água morna ~5 min e esfregar: o papel sai, o toner fica' : '4. falhas? retoque com caneta permanente', W / 2, 26, '#fde68a', 13); }
      return;
    }
    if (a === 'corrosao') {
      /* corte (em cima) e a placa vista de cima (embaixo); progresso pela temperatura, agitação e tempo */
      const taxa = Math.pow(2, (st.temp - 25) / 10) * (st.agitar ? 1.6 : 1) / (30 * 60) * 1;   /* fração por s (30 min a 25 °C parado) */
      st.prog = Math.min(1.6, (st.prog || 0) + (st.dt || 0) * taxa * 60);   /* ×60: 1 s de animação = 1 min de banho (com a velocidade) */
      if (W < 50) return;   /* só o progresso (o 3D está na tela) */
      const p = st.prog, x0 = 60, L = W - 120, y = 92, cu = 26;
      rot('corte da placa no banho (ampliado)', W / 2, 22, '#94a3b8', 12);
      g.fillStyle = 'rgba(120,53,15,.35)'; g.fillRect(20, 34, W - 40, 120);   /* o líquido marrom */
      g.fillStyle = '#7a5c3a'; g.fillRect(x0, y + cu, L, 40); rot('base (fenolite / fibra)', x0 + L / 2, y + cu + 26, '#e7d3b8', 11);
      for (let s = 0; s < 8; s++) {
        const xs = x0 + s * L / 8, w = L / 8, trilha = s % 2 === 0;
        if (trilha) { const und = Math.max(0, p - 1) * w * 0.25; g.fillStyle = '#d97706'; g.beginPath(); g.moveTo(xs + und, y + cu); g.lineTo(xs + und * 0.4, y); g.lineTo(xs + w - und * 0.4, y); g.lineTo(xs + w - und, y + cu); g.fill(); g.fillStyle = '#111827'; g.fillRect(xs, y - 7, w, 7); }
        else { const h = cu * Math.max(0, 1 - p); g.fillStyle = '#d97706'; g.fillRect(xs, y + cu - h, w, h); if (p < 1) for (let b = 0; b < 3; b++) { g.fillStyle = 'rgba(253,224,71,.6)'; g.beginPath(); g.arc(xs + w * (0.2 + 0.3 * b), y + cu - h - 4 - ((t * 20 + b * 7) % 30), 2, 0, TAU); g.fill(); } }
      }
      rot('toner (protege)', x0 + L / 16, y - 12, '#cbd5e1', 10.5); rot('cobre exposto: FeCl₃ + Cu → FeCl₂ + CuCl', x0 + 3 * L / 16, y - 24, '#fdba74', 10.5);
      if (p > 1) rot('⚠ passou do ponto: corrosão lateral comendo as trilhas por baixo do toner', W / 2, y + cu + 58, '#fca5a5', 12);
      /* vista de cima */
      const k = Math.min((W * 0.5) / W_MM, (H - 200) / H_MM), bx = 40, by = 178;
      g.fillStyle = '#7a5c3a'; g.fillRect(bx, by, W_MM * k, H_MM * k);
      g.globalAlpha = Math.max(0, 1 - p); g.fillStyle = '#d97706'; g.fillRect(bx, by, W_MM * k, H_MM * k); g.globalAlpha = 1;
      desenharCobre(g, bx, by, k, { cor: '#d97706', larg: 1.6 * (p > 1 ? 1 - (p - 1) * 0.5 : 1) }); desenharCobre(g, bx, by, k, { cor: 'rgba(17,24,39,.85)', larg: 1.6, pad: 2 });
      const minutos = p * 30 / (Math.pow(2, (st.temp - 25) / 10) * (st.agitar ? 1.6 : 1));
      [['temperatura: ' + st.temp + ' °C' + (st.temp > 55 ? ' ⚠ vapores!' : ''), st.temp > 55 ? '#fca5a5' : '#e2e8f0'], ['agitação: ' + (st.agitar ? 'sim (mais rápido e por igual)' : 'não'), '#e2e8f0'], ['tempo de banho: ~' + fmt(minutos, 0) + ' min', '#e2e8f0'], ['cobre exposto removido: ' + Math.round(Math.min(1, p) * 100) + ' %', p >= 1 ? '#86efac' : '#fde68a'], [p >= 1 && p < 1.15 ? '✔ tire agora e lave em água corrente' : p >= 1.15 ? '✗ deixou demais' : 'ainda há cobre entre as trilhas', p >= 1 && p < 1.15 ? '#86efac' : '#94a3b8']].forEach(([tx, c], i) => rot(tx, bx + W_MM * k + 24, by + 18 + i * 20, c, 12.5, 'left'));
      return;
    }
    if (a === 'furacao') {
      const k = Math.min((W - 300) / W_MM, (H - 80) / H_MM), x0 = 30, y0 = 40, p = (t % 10) / 10;
      g.fillStyle = '#7a5c3a'; g.fillRect(x0, y0, W_MM * k, H_MM * k);
      desenharCobre(g, x0, y0, k, { cor: p > 0.7 ? '#cbd5e1' : '#d97706', furos: false });
      const nf = Math.floor(p / 0.6 * PADS.length);
      PADS.slice(0, Math.min(PADS.length, nf)).forEach(([x, y]) => { g.fillStyle = '#060b16'; g.beginPath(); g.arc(x0 + x * k, y0 + y * k, 0.5 * k, 0, TAU); g.fill(); });
      if (p < 0.6) { const [x, y] = PADS[Math.min(PADS.length - 1, nf)]; g.fillStyle = '#94a3b8'; g.fillRect(x0 + x * k - 3, y0 + y * k - 60, 6, 58); rot('broca 1,0 mm', x0 + x * k, y0 + y * k - 66, '#cbd5e1', 11); }
      rot(p < 0.6 ? '1. furos do lado do cobre: 0,8 (CI), 1,0 (geral), 1,2–1,5 mm (conectores)' : p < 0.7 ? '2. acetona: tira o toner' : '3. estanhado: protege e facilita a solda', W / 2, 24, '#fde68a', 13);
      return;
    }
    if (a === 'solda') {
      const cx = W * 0.4, yP = H * 0.62, p = (t % 8) / 8, def = st.defeito;
      /* placa em corte com furo, pad em cima, terminal atravessando */
      g.fillStyle = '#7a5c3a'; g.fillRect(cx - 160, yP, 320, 40); g.fillStyle = '#060b16'; g.fillRect(cx - 7, yP, 14, 40);
      g.fillStyle = '#d97706'; g.fillRect(cx - 40, yP - 5, 33, 5); g.fillRect(cx + 7, yP - 5, 33, 5);
      g.fillStyle = '#cbd5e1'; g.fillRect(cx - 2.5, yP - 70, 5, 120); rot('terminal do componente', cx + 70, yP - 60, '#cbd5e1', 11);
      /* solda */
      const vol = def === 'pouca' ? 0.35 : def === 'ponte' ? 1.6 : 1, fase = p < 0.15 ? 0 : p < 0.55 ? (p - 0.15) / 0.4 : 1;
      if (fase > 0) {
        g.fillStyle = def === 'fria' ? '#9ca3af' : '#e5e7eb';
        if (def === 'fria') { g.beginPath(); g.ellipse(cx, yP - 14, 22 * fase, 16 * fase, 0, 0, TAU); g.fill(); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(75,85,99,.6)'; g.fillRect(cx - 18 + (i * 7) % 36, yP - 26 + (i * 11) % 24, 2, 2); } g.fillStyle = '#060b16'; g.fillRect(cx - 40, yP - 5, 16, 5); g.fillRect(cx + 24, yP - 5, 16, 5); }
        else { const hh = 34 * fase * vol, rb = 36 * Math.min(1, fase * 1.2) * (def === 'ponte' ? 1.8 : 1); g.beginPath(); g.moveTo(cx - rb, yP - 2); g.quadraticCurveTo(cx - 6, yP - 6, cx - 3, yP - hh); g.lineTo(cx + 3, yP - hh); g.quadraticCurveTo(cx + 6, yP - 6, cx + rb, yP - 2); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(cx - rb * 0.5, yP - 10, 6, 3); }
        if (def === 'bolhas') for (let i = 0; i < 6; i++) { g.fillStyle = '#4b5563'; g.beginPath(); g.arc(cx - 18 + i * 7, yP - 6 - (i % 3) * 5, 2.5, 0, TAU); g.fill(); }
        if (def === 'ponte') { g.fillStyle = '#d97706'; g.fillRect(cx + 70, yP - 5, 30, 5); rot('pad vizinho ligado por engano (curto)', cx + 120, yP + 60, '#fca5a5', 11); }
      }
      /* ferro e fio */
      const ferroOn = p < 0.75; if (ferroOn) { g.save(); g.translate(cx - 9, yP - 6); g.rotate(-0.75); g.fillStyle = '#a3a3a3'; g.fillRect(-120, -5, 120, 10); g.fillStyle = '#525252'; g.fillRect(-200, -9, 80, 18); g.restore(); g.fillStyle = 'rgba(251,146,60,.35)'; g.beginPath(); g.arc(cx - 6, yP - 6, 22, 0, TAU); g.fill(); rot('ponta ~' + (st.semChumbo ? 370 : 330) + ' °C em pad + terminal', cx - 150, yP - 100, '#fdba74', 11); }
      if (p > 0.12 && p < 0.6) { g.strokeStyle = '#e5e7eb'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 12, yP - 10); g.lineTo(cx + 90, yP - 90); g.stroke(); g.lineWidth = 1; rot('fio de solda pelo lado oposto à ponta', cx + 120, yP - 96, '#e5e7eb', 11); }
      const passos = ['1. aquecer pad e terminal juntos (~1 s)', '2. alimentar a solda na junta (não na ponta)', '3. tirar o fio, depois o ferro', '4. não mexer até solidificar'];
      const ip = p < 0.15 ? 0 : p < 0.6 ? 1 : p < 0.75 ? 2 : 3; passos.forEach((s, i) => rot(s, W * 0.74, 60 + i * 22, i === ip ? '#fde68a' : '#64748b', 12.5, 'left'));
      const veredito = { boa: ['✔ filete côncavo, liso e brilhante, molhando o pad todo', '#86efac'], fria: ['✗ solda fria: opaca, granulada, em bola — não molhou (pouco calor / mexeu): mau contato', '#fca5a5'], bolhas: ['✗ bolhas/vazios: fluxo ou umidade presos, sujeira, calor de menos', '#fca5a5'], ponte: ['✗ ponte: solda demais — retire com a malha dessoldadora', '#fca5a5'], pouca: ['✗ pouca solda: o terminal não ficou envolvido', '#fca5a5'] }[def || 'boa'];
      rot(veredito[0], W / 2, H - 16, veredito[1], 13);
      return;
    }
    if (a === 'ligar') {
      /* bateria → fusível → diodo → resistor → LED → volta */
      const V = st.v, LED = { vermelho: 2.0, verde: 2.2, azul: 3.1, branco: 3.2 }[st.led] || 2, I = st.ma / 1000, R = Math.max(0, (V - LED) / I), Rcom = [100, 150, 220, 330, 470, 680, 1000, 1500, 2200].find((x) => x >= R) || 2200, Ireal = Math.max(0, (V - LED - (st.diodo ? 0.7 : 0)) / Rcom);
      const pts = [[100, 120], [300, 120], [460, 120], [560, 120], [560, 300], [100, 300], [100, 120]];
      g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.lineWidth = 1;
      g.fillStyle = '#111827'; g.fillRect(70, 170, 60, 80); g.fillStyle = '#ef4444'; g.fillRect(70, 170, 60, 10); rot('+', 100, 165, '#ef4444', 16); rot('−', 100, 268, '#94a3b8', 16); rot(V + ' V', 100, 215, '#e5e7eb', 14);
      g.fillStyle = '#e5e7eb'; g.fillRect(170, 112, 50, 16); rot('fusível', 195, 104, '#cbd5e1', 11);
      if (st.diodo) { g.fillStyle = '#111827'; g.fillRect(240, 110, 40, 20); g.fillStyle = '#e5e7eb'; g.fillRect(272, 110, 6, 20); rot('diodo (inversão)', 260, 104, '#cbd5e1', 11); }
      g.fillStyle = '#c2a36b'; g.fillRect(340, 112, 70, 16); ['#facc15', '#7c3aed', '#7f1d1d'].forEach((c, i) => { g.fillStyle = c; g.fillRect(352 + i * 14, 112, 6, 16); }); rot(Rcom + ' Ω', 375, 104, '#fde68a', 12);
      const brilho = Math.min(1, Ireal / 0.02); const corL = { vermelho: '255,60,60', verde: '60,255,100', azul: '80,120,255', branco: '255,255,255' }[st.led] || '255,60,60';
      g.fillStyle = 'rgba(' + corL + ',' + (0.25 + 0.75 * brilho) + ')'; g.beginPath(); g.arc(560, 200, 18, 0, TAU); g.fill(); const rg = g.createRadialGradient(560, 200, 0, 560, 200, 60); rg.addColorStop(0, 'rgba(' + corL + ',' + 0.5 * brilho + ')'); rg.addColorStop(1, 'rgba(' + corL + ',0)'); g.fillStyle = rg; g.beginPath(); g.arc(560, 200, 60, 0, TAU); g.fill(); rot('LED ' + st.led + ' (Vf ≈ ' + fmt(LED, 1) + ' V)', 610, 205, '#e2e8f0', 12, 'left');
      /* elétrons: saem do − e vão para o + (sentido real), a corrente convencional é o contrário */
      const per = pts.reduce((a2, p2, i) => (i ? a2 + Math.hypot(p2[0] - pts[i - 1][0], p2[1] - pts[i - 1][1]) : 0), 0);
      for (let d = 0; d < per; d += 22) { let dd = (per - ((d + t * 60 * Math.min(1, Ireal / 0.01)) % per)); let i = 1; while (i < pts.length) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (dd <= L) break; dd -= L; i++; } if (i >= pts.length) continue; const a1 = pts[i - 1], b1 = pts[i], L = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]) || 1; g.fillStyle = '#7dd3fc'; g.beginPath(); g.arc(a1[0] + (b1[0] - a1[0]) * dd / L, a1[1] + (b1[1] - a1[1]) * dd / L, 3, 0, TAU); g.fill(); }
      rot('R = (V − Vf) / I = (' + V + ' − ' + fmt(LED, 1) + ') / ' + fmt(I, 3) + ' A = ' + fmt(R, 0) + ' Ω → comercial ' + Rcom + ' Ω', W / 2, 40, '#fde68a', 13.5);
      rot('corrente ≈ ' + fmt(Ireal * 1000, 1) + ' mA · potência no resistor ≈ ' + fmt(Ireal * Ireal * Rcom, 3) + ' W' + (st.diodo ? ' (o diodo come ~0,7 V)' : ''), W / 2, 62, '#cbd5e1', 12.5);
      rot('● elétrons (do − para o +); a corrente "convencional" é contada do + para o −', W / 2, H - 16, '#7dd3fc', 11.5);
    }
  }
  /* ─────────── 3D por aba (corte da placa; corrosão na bandeja; a junta de solda) ─────────── */
  function tex(T, desenhar, w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); desenhar(g, w, h); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t._cv = cv; t._g = g; return t; }
  /* [324ª] "Os modelos 3D da placa de circuito devem ser mais detalhados. A corrosão deve acontecer de forma visível. Deve ter botões para
   * ver ângulos específicos. Verificar se há 'z-fighting'." — o cobre agora é uma face própria afastada da base (com polygonOffset, antes
   * ficava a 0,01 mm do topo e "brigava" com ele), a parte corroída mostra a fenolite clara (contraste com o cobre) com uma frente de ataque
   * irregular que avança com o tempo, os componentes têm corpo, faixas de cor e pernas que atravessam os furos, e há câmeras prontas. */
  const RUIDO = (() => { const nx = 96, ny = 64, a = new Float32Array(nx * ny); let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; for (let i = 0; i < a.length; i++) a[i] = rnd(); for (let k = 0; k < 3; k++) { const b = new Float32Array(a.length); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < nx && yy < ny) { s += a[yy * nx + xx]; n++; } } b[y * nx + x] = s / n; } a.set(b); } let mn = 1, mx = 0; a.forEach((v) => { mn = Math.min(mn, v); mx = Math.max(mx, v); }); for (let i = 0; i < a.length; i++) { const bx = (i % nx) / nx, by = Math.floor(i / nx) / ny, borda = Math.min(bx, 1 - bx, by, 1 - by); a[i] = 0.75 * (a[i] - mn) / (mx - mn) + 0.25 * (1 - Math.min(1, borda * 4)); } return { nx, ny, a }; })();
  /* componentes do pisca-pisca: [tipo, x, y, rotação (rad), rótulo] em mm da placa */
  const COMPS = [['res', 13, 8, 0, 'R1 470 Ω'], ['res', 18, 20, 0, 'R2 10 kΩ'], ['res', 42, 20, 0, 'R3 10 kΩ'], ['tr', 30, 24, 0, 'Q1 (TO-92)'], ['tr', 48, 28, 0, 'Q2 (TO-92)'], ['cap', 54, 12, 0, 'C1 100 µF'], ['cap', 36, 32, 0, 'C2 100 µF'], ['led', 6, 32, 0, 'LED']];
  const VISTAS_PCB = {
    geral: ['⤢ geral', [0, 0, 0], 0.12, 0.6, 0.7], cima: ['⬇ de cima', [0, 0, 0], 0.085, 0, 1.5], baixo: ['⬆ por baixo (lado do cobre)', [0, 0, 0], 0.085, 0, -1.42],
    lateral: ['▭ de lado (espessura)', [0, 0, 0], 0.07, 1.5708, 0.04], corte: ['🔪 corte das camadas', [0.04, 0.009, 0], 0.035, 0.3, 0.25], bandeja: ['🧪 bandeja', [0, 0.001, 0], 0.095, 0.4, 0.95],
    trilha: ['🔍 trilha de perto', [0.0, 0.001, 0.004], 0.018, 0.5, 0.75], junta: ['🔬 junta de solda', [-0.01, 0.0016, 0.004], 0.014, 0.5, 0.45], comps: ['🧩 componentes', [0, 0.004, 0], 0.055, 0.7, 0.45],
  };
  const VISTAS_ABA = { industria: ['geral', 'cima', 'lateral', 'corte'], limpeza: ['geral', 'cima', 'trilha'], transfer: ['geral', 'cima', 'trilha'], corrosao: ['geral', 'bandeja', 'cima', 'trilha', 'lateral'], furacao: ['geral', 'cima', 'baixo', 'comps', 'lateral'], solda: ['geral', 'junta', 'comps', 'baixo', 'lateral'], ligar: ['geral', 'comps', 'cima', 'baixo'] };
  function cena3D(palco, st) {
    const MM = window.Mini3D; const P = MM && MM.criar(palco, { fundo: 0x0b1220, alvo: [0, 0, 0], dist: 0.12, yaw: 0.6, pitch: 0.7, distMin: 0.004 }); if (!P) return null;
    const T = P.T, M = MM.M, g = new T.Group(); P.cena.add(g); const mm = 0.001;
    const X = (x) => (x - W_MM / 2) * mm, Z = (y) => (y - H_MM / 2) * mm;
    let objs = {};
    const perna = (pts, cor) => M.tubo(T, pts, 0.25 * mm, M.mat(T, cor || 0xcbd5e1, { metalness: 0.85, roughness: 0.3 }), 24);
    const componente = (grp, [tipo, x, y, ang, nome], cobreEmbaixo) => {
      const c = new T.Group(); c.position.set(X(x), 0.8 * mm, Z(y)); c.rotation.y = ang; grp.add(c); const fundo = cobreEmbaixo ? -1.3 * mm : -0.2 * mm;
      if (tipo === 'res') {   /* corpo bege com 4 faixas (amarelo-violeta-marrom-dourado = 470 Ω) e pernas dobradas a 90° entrando nos furos */
        const corpo = M.cil(T, 1.1 * mm, 1.1 * mm, 6 * mm, M.mat(T, 0xd6c29a, { roughness: 0.7 }), 0, 1.4 * mm, 0, 18); corpo.rotation.z = Math.PI / 2; c.add(corpo);
        [[-2, 0xeab308], [-1, 0x7c3aed], [0, 0x78350f], [2, 0xd4a017]].forEach(([dx, cor]) => { const f = M.cil(T, 1.13 * mm, 1.13 * mm, 0.55 * mm, M.mat(T, cor, { roughness: 0.5 }), dx * mm, 1.4 * mm, 0, 18); f.rotation.z = Math.PI / 2; c.add(f); });
        [-1, 1].forEach((sg) => { c.add(perna([[sg * 3 * mm, 1.4 * mm, 0], [sg * 5.2 * mm, 1.4 * mm, 0], [sg * 6 * mm, 1.0 * mm, 0], [sg * 6 * mm, fundo, 0]])); });
      } else if (tipo === 'tr') {   /* TO-92: meio cilindro preto com a face plana e 3 pernas a 1,27 mm */
        const corpo = new T.Mesh(new T.CylinderGeometry(2.3 * mm, 2.3 * mm, 4.5 * mm, 24, 1, false, 0, Math.PI), M.mat(T, 0x111827, { roughness: 0.6 })); corpo.position.set(0, 5 * mm, -0.6 * mm); c.add(corpo);
        const face = M.caixa(T, 4.6 * mm, 4.5 * mm, 0.05 * mm, M.mat(T, 0x1f2937), 0, 5 * mm, -0.62 * mm); c.add(face);
        [-1.27, 0, 1.27].forEach((dx) => c.add(perna([[dx * mm, 2.8 * mm, 0], [dx * mm, 1 * mm, 0], [dx * 0.6 * mm, 0.2 * mm, 0], [dx * 0.6 * mm, fundo, 0]])));
      } else if (tipo === 'cap') {   /* eletrolítico: capa azul com a faixa do "−", topo de alumínio com a cruz de alívio */
        const corpo = M.cil(T, 2.5 * mm, 2.5 * mm, 7 * mm, M.mat(T, 0x1e3a8a, { roughness: 0.45 }), 0, 4.6 * mm, 0, 28); c.add(corpo);
        const faixa = new T.Mesh(new T.CylinderGeometry(2.52 * mm, 2.52 * mm, 7 * mm, 12, 1, true, -0.4, 0.8), M.mat(T, 0xe2e8f0)); faixa.position.set(0, 4.6 * mm, 0); c.add(faixa);
        const topo = M.cil(T, 2.35 * mm, 2.35 * mm, 0.2 * mm, M.mat(T, 0xd1d5db, { metalness: 0.8, roughness: 0.3 }), 0, 8.15 * mm, 0, 28); c.add(topo);
        [0, Math.PI / 2].forEach((r) => { const k = M.caixa(T, 3.6 * mm, 0.1 * mm, 0.25 * mm, M.mat(T, 0x6b7280), 0, 8.26 * mm, 0); k.rotation.y = r; c.add(k); });
        [-1, 1].forEach((sg) => c.add(perna([[sg * 1.25 * mm, 1.1 * mm, 0], [sg * 1.25 * mm, fundo, 0]])));
      } else if (tipo === 'led') {   /* LED 5 mm: cúpula + aba + pernas (a mais longa é o ânodo) */
        const mat = new T.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 });
        const corpo = M.cil(T, 2.5 * mm, 2.5 * mm, 5 * mm, mat, 0, 4 * mm, 0, 24); c.add(corpo);
        const cup = new T.Mesh(new T.SphereGeometry(2.5 * mm, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat); cup.position.y = 6.5 * mm; c.add(cup);
        const aba = M.cil(T, 2.9 * mm, 2.9 * mm, 0.9 * mm, mat, 0, 1.95 * mm, 0, 24); c.add(aba); objs.led = corpo; objs.ledMats = [mat];
        [-1, 1].forEach((sg) => c.add(perna([[sg * 1.27 * mm, 1.5 * mm, 0], [sg * 1.27 * mm, fundo, 0]])));
      }
      P.rotulo(c.children[0], nome, 'rgba(226,232,240,.92)');
      return c;
    };
    const montar = () => {
      P.esvaziar(); P.cena.add(g); g.clear(); g.rotation.set(0, 0, 0); objs = {};
      const montada = st.aba === 'solda' || st.aba === 'ligar' || st.aba === 'furacao';
      const ind = st.aba === 'industria';
      /* base: FR-4 (amarelo-esverdeado) na indústria, fenolite FR-1 (bege) em casa */
      const corBase = ind ? 0xb5b36a : 0xc9a46a;
      const base = new T.Mesh(new T.BoxGeometry(W_MM * mm, 1.6 * mm, H_MM * mm), M.mat(T, corBase, { roughness: 0.85 })); g.add(base); P.rotulo(base, ind ? 'FR-4 (fibra de vidro + epóxi)' : 'base de fenolite (FR-1)');
      /* o cobre: face própria a 35 µm do topo (exagerado para 0,05 mm) + polygonOffset → sem z-fighting */
      const tc = tex(T, (gg, w, h) => { gg.fillStyle = '#d97706'; gg.fillRect(0, 0, w, h); }, 960, 640);
      tc.anisotropy = 4;
      const matC = new T.MeshStandardMaterial({ map: tc, metalness: 0.55, roughness: 0.38, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const cobre = new T.Mesh(new T.PlaneGeometry(W_MM * mm, H_MM * mm), matC);
      if (montada) { cobre.rotation.x = Math.PI / 2; cobre.position.y = -0.85 * mm; cobre.scale.y = -1; } else { cobre.rotation.x = -Math.PI / 2; cobre.position.y = 0.85 * mm; }
      g.add(cobre); objs.cobre = cobre; objs.tc = tc;
      P.rotulo(cobre, montada ? 'cobre (lado da solda, embaixo)' : 'cobre (35 µm)', 'rgba(253,186,116,.95)');
      if (montada) {   /* lado dos componentes: serigrafia branca (nomes e contornos) */
        const ts = tex(T, (gg, w, h) => { gg.fillStyle = '#c9a46a'; gg.fillRect(0, 0, w, h); const k = w / W_MM; gg.strokeStyle = '#f8fafc'; gg.fillStyle = '#f8fafc'; gg.lineWidth = 2; gg.font = 'bold ' + Math.round(2.2 * k) + 'px monospace'; COMPS.forEach(([t, x, y, , n]) => { const r = t === 'res' ? [7.5, 1.8] : [3.2, 3.2]; gg.strokeRect((x - r[0]) * k, (y - r[1]) * k, 2 * r[0] * k, 2 * r[1] * k); gg.fillText(n.split(' ')[0], (x - r[0]) * k, (y - r[1] - 0.6) * k); }); gg.fillStyle = '#111'; PADS.forEach(([x, y]) => { gg.beginPath(); gg.arc(x * k, y * k, 0.5 * k, 0, TAU); gg.fill(); }); }, 960, 640);
        const topo = new T.Mesh(new T.PlaneGeometry(W_MM * mm, H_MM * mm), new T.MeshStandardMaterial({ map: ts, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); topo.rotation.x = -Math.PI / 2; topo.position.y = 0.82 * mm; g.add(topo);
      }
      if (st.aba === 'corrosao') {
        const band = new T.Mesh(new T.BoxGeometry(W_MM * 1.5 * mm, 8 * mm, H_MM * 1.5 * mm), new T.MeshPhysicalMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.16, roughness: 0.1, side: T.DoubleSide, depthWrite: false })); band.position.y = 2 * mm; g.add(band); P.rotulo(band, 'bandeja de plástico/vidro (nunca metal)', 'rgba(203,213,225,.95)');
        const fundoB = M.caixa(T, W_MM * 1.5 * mm, 0.4 * mm, H_MM * 1.5 * mm, M.mat(T, 0xf1f5f9, { roughness: 0.3 }), 0, -2.2 * mm, 0); g.add(fundoB);
        const liq = new T.Mesh(new T.BoxGeometry(W_MM * 1.48 * mm, 5 * mm, H_MM * 1.48 * mm), new T.MeshStandardMaterial({ color: 0x7c2d12, transparent: true, opacity: 0.28, depthWrite: false })); liq.position.y = 0.4 * mm; liq.renderOrder = 2; g.add(liq); objs.liq = liq; P.rotulo(liq, 'percloreto de ferro (40–45 °C)', 'rgba(251,191,36,.95)');
        /* pés: a placa não encosta no fundo (o líquido corrói por igual) */
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(M.cil(T, 1 * mm, 1 * mm, 1.2 * mm, M.mat(T, 0x334155), a * 27 * mm, -1.4 * mm, b * 17 * mm, 10)));
        objs.bolhas = []; for (let i = 0; i < 60; i++) { const b = new T.Mesh(new T.SphereGeometry(0.3 * mm, 8, 6), new T.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.7 })); b.userData.k = i; g.add(b); objs.bolhas.push(b); }
      }
      if (montada) {
        const comp = new T.Group(); g.add(comp); objs.comp = comp;
        COMPS.forEach((c) => componente(comp, c, true));
        objs.juntas = PADS.map(([x, y]) => { const j = new T.Mesh(new T.ConeGeometry(1.8 * mm, 1.0 * mm, 22, 1, false), M.mat(T, 0xe5e7eb, { metalness: 0.45, roughness: 0.22 })); j.position.set(X(x), -0.9 * mm - 0.5 * mm, Z(y)); j.rotation.x = Math.PI; j.scale.setScalar(0.001); g.add(j); return j; });
        const ferro = new T.Group(); g.add(ferro); objs.ferro = ferro; ferro.add(M.cil(T, 0.4 * mm, 1.2 * mm, 8 * mm, M.mat(T, 0xa3a3a3, { metalness: 0.8 }), 0, 4 * mm, 0, 12)); ferro.add(M.cil(T, 2 * mm, 2 * mm, 30 * mm, M.mat(T, 0x404040), 0, 23 * mm, 0, 14)); P.rotulo(ferro, 'ferro de solda (~330 °C)', 'rgba(251,146,60,.95)');
        const fio = M.tubo(T, [[0, 8 * mm, 0], [0.4 * mm, 5 * mm, 0], [0.2 * mm, 2.2 * mm, 0]], 0.35 * mm, M.mat(T, 0xd1d5db, { metalness: 0.9, roughness: 0.25 })); objs.fio = fio; g.add(fio); P.rotulo(fio, 'fio de solda (estanho)', 'rgba(229,231,235,.95)');
        if (st.aba === 'ligar') {   /* bateria 9 V com o clipe e os fios vermelho/preto até os pads de entrada */
          const bat = new T.Group(); bat.position.set(X(-14), 4 * mm, Z(20)); g.add(bat); bat.add(M.caixa(T, 17 * mm, 8 * mm, 26 * mm, M.mat(T, 0x1f2937, { roughness: 0.5 })));
          bat.add(M.caixa(T, 17.2 * mm, 8.2 * mm, 9 * mm, M.mat(T, 0xeab308), 0, 0, 6 * mm)); bat.add(M.cil(T, 1.6 * mm, 1.6 * mm, 2 * mm, M.mat(T, 0xd1d5db, { metalness: 0.8 }), -3 * mm, 5 * mm, -9 * mm, 14));
          P.rotulo(bat.children[0], 'bateria 9 V', 'rgba(254,240,138,.95)');
          g.add(M.tubo(T, [[X(-11), 9 * mm, Z(11)], [X(-3), 9 * mm, Z(8)], [X(6), 3 * mm, Z(8)], [X(6), 0.9 * mm, Z(8)]], 0.5 * mm, M.mat(T, 0xdc2626)));
          g.add(M.tubo(T, [[X(-7), 9 * mm, Z(11)], [X(-2), 8 * mm, Z(30)], [X(6), 3 * mm, Z(32)], [X(6), 0.9 * mm, Z(32)]], 0.5 * mm, M.mat(T, 0x111827)));
        }
        if (st.aba === 'solda') { g.rotation.x = Math.PI; }   /* na soldagem, vista de baixo (lado do cobre) */
      }
      if (ind) {
        const camadas = [[0.3, 0x166534, 'máscara de solda (verde)'], [0.035, 0xd97706, 'cobre'], [1.6, 0xa3a35c, 'núcleo FR-4'], [0.035, 0xd97706, 'cobre'], [0.3, 0x166534, 'máscara']];
        let y = 6 * mm; camadas.forEach(([h, c, n]) => { const b = M.caixa(T, 14 * mm, Math.max(0.15, h) * mm * 3, 8 * mm, M.mat(T, c, { roughness: 0.5 }), 40 * mm, y, 0); g.add(b); P.rotulo(b, n, 'rgba(226,232,240,.95)'); y += Math.max(0.15, h) * mm * 3 + 0.4 * mm; });
        const furo = M.cil(T, 0.6 * mm, 0.6 * mm, y - 6 * mm, M.mat(T, 0xd97706, { metalness: 0.8 }), 40 * mm, 6 * mm + (y - 6 * mm) / 2, 0, 16); g.add(furo); P.rotulo(furo, 'furo metalizado (via)', 'rgba(253,186,116,.95)');
        /* tramas da fibra de vidro na lateral da fatia do núcleo */
        for (let i = 0; i < 6; i++) g.add(M.caixa(T, 14.05 * mm, 0.12 * mm, 0.3 * mm, M.mat(T, 0xe7e5c0), 40 * mm, 6 * mm + 0.9 * mm + 0.55 * mm + i * 0.6 * mm, -3.6 * mm + i * 1.4 * mm));
      }
      objs.vistas = (VISTAS_ABA[st.aba] || ['geral']).map((k) => [k, VISTAS_PCB[k][0]]);
    };
    const irVista = (k) => { const v = VISTAS_PCB[k]; if (!v) return; P.focar(v[1], v[2]); P.orb.yaw = v[3]; P.orb.pitch = v[4]; };
    montar();
    let abaFeita = st.aba;
    const api = {
      P, irVista, get vistas() { return objs.vistas; },
      atualizar() {
        if (st.aba !== abaFeita) { abaFeita = st.aba; montar(); if (api.aoMontar) api.aoMontar(); irVista('geral'); }
        const tc = objs.tc; if (!tc) return; const gg = tc._g, w = tc._cv.width, h = tc._cv.height, k = w / W_MM;
        const p = st.aba === 'corrosao' ? Math.min(1.6, st.prog || 0) : st.aba === 'limpeza' || st.aba === 'transfer' ? 0 : 1;
        const SUB = '#e9d5a1', CU = st.aba === 'limpeza' ? '#e8956a' : '#d97706';
        if (st.aba === 'industria') {   /* produto final: máscara verde, cobre por baixo dela mais escuro, pads estanhados (HASL) e serigrafia */
          if (!tc._ind) { tc._ind = 1; gg.fillStyle = '#166534'; gg.fillRect(0, 0, w, h); desenharCobre(gg, 0, 0, k, { cor: '#15803d', pad: 0.01 }); gg.fillStyle = '#e5e7eb'; PADS.forEach(([x, y]) => { gg.beginPath(); gg.arc(x * k, y * k, 2 * k, 0, TAU); gg.fill(); }); gg.fillStyle = '#111'; PADS.forEach(([x, y]) => { gg.beginPath(); gg.arc(x * k, y * k, 0.5 * k, 0, TAU); gg.fill(); }); gg.fillStyle = '#f8fafc'; gg.font = 'bold ' + Math.round(2.4 * k) + 'px monospace'; COMPS.forEach(([, x, y, , n]) => gg.fillText(n.split(' ')[0], (x - 2) * k, (y - 3) * k)); tc.needsUpdate = true; }
        } else {
          gg.fillStyle = CU; gg.fillRect(0, 0, w, h);
          if (p > 0) {   /* a frente de ataque: o FeCl₃ começa pelas bordas e por onde agita mais; escurece (óxido) e então some, mostrando a fenolite */
            const R = RUIDO, cw = w / R.nx, ch = h / R.ny;
            for (let yy = 0; yy < R.ny; yy++) for (let xx = 0; xx < R.nx; xx++) { const v = R.a[yy * R.nx + xx], lim = p * 1.15; if (v < lim - 0.12) { gg.fillStyle = SUB; gg.fillRect(xx * cw, yy * ch, cw + 0.6, ch + 0.6); } else if (v < lim) { gg.fillStyle = v < lim - 0.06 ? '#9a6b3c' : '#b45309'; gg.fillRect(xx * cw, yy * ch, cw + 0.6, ch + 0.6); } }
          }
          if (st.aba === 'limpeza') { const q = Math.min(1, (st.t % 12) / 6); gg.globalAlpha = 0.45 * (1 - q); gg.fillStyle = '#7c4a1e'; gg.fillRect(0, 0, w, h); gg.globalAlpha = 1; }
          const montada = st.aba === 'furacao' || st.aba === 'solda' || st.aba === 'ligar';
          if (montada) { gg.fillStyle = SUB; gg.fillRect(0, 0, w, h); }
          desenharCobre(gg, 0, 0, k, { cor: montada ? '#cbd5e1' : CU, larg: 1.6 * (p > 1 ? 1 - (p - 1) * 0.5 : 1), furos: montada });
          if (st.aba === 'transfer' || (st.aba === 'corrosao' && p < 1.05)) desenharCobre(gg, 0, 0, k, { cor: 'rgba(17,24,39,.92)' });
          tc.needsUpdate = true;
        }
        if (objs.liq) objs.liq.material.color.setHex(p > 0.6 ? 0x4d2a14 : 0x7c2d12);   /* a solução escurece/esverdeia conforme leva cobre */
        if (objs.bolhas) objs.bolhas.forEach((b) => { const i = b.userData.k, u = ((st.t * (st.agitar ? 0.4 : 0.15) + i * 0.137) % 1); b.position.set(((i * 13.7) % W_MM - W_MM / 2) * mm, 1 * mm + u * 2.5 * mm, ((i * 7.3) % H_MM - H_MM / 2) * mm); b.visible = p < 1; });
        if (objs.juntas) { const n = st.aba === 'solda' ? Math.floor((st.t / 1.2) % (PADS.length + 3)) : PADS.length; objs.juntas.forEach((j, i) => { const v = i < n ? 1 : i === n ? Math.min(1, (st.t / 1.2) % 1 * 1.4) : 0.001; j.scale.setScalar(Math.max(0.001, v * (st.defeito === 'pouca' ? 0.5 : st.defeito === 'fria' ? 1.15 : 1))); j.material.color.setHex(st.defeito === 'fria' ? 0x9ca3af : 0xe5e7eb); j.material.roughness = st.defeito === 'fria' ? 0.9 : 0.2; }); const pj = PADS[Math.min(PADS.length - 1, n)]; if (objs.ferro) { objs.ferro.visible = st.aba === 'solda'; objs.ferro.position.set((pj[0] - W_MM / 2 + 1.6) * mm, -3 * mm, (pj[1] - H_MM / 2) * mm); objs.ferro.rotation.set(Math.PI, 0, 0.6); } if (objs.fio) { objs.fio.visible = st.aba === 'solda'; objs.fio.position.set((pj[0] - W_MM / 2 - 1.2) * mm, -2.2 * mm * 0, (pj[1] - H_MM / 2) * mm); objs.fio.rotation.set(Math.PI, 0, -0.5); } }
        if (objs.ledMats) { const V = st.v, LED = { vermelho: 2.0, verde: 2.2, azul: 3.1, branco: 3.2 }[st.led] || 2; const cor = { vermelho: 0xef4444, verde: 0x22c55e, azul: 0x3b82f6, branco: 0xf8fafc }[st.led] || 0xef4444; objs.ledMats.forEach((m) => { m.emissiveIntensity = st.aba === 'ligar' ? Math.max(0.05, Math.min(2.5, (V - LED) / 3)) : 0.1; m.color.setHex(cor); m.emissive.setHex(cor); }); }
      },
      destruir() { P.destruir(); },
    };
    return api;
  }
  /* ─────────── janela ─────────── */
  let J = null;
  function css() {
    if (document.getElementById('pcbE-css')) return; const s = document.createElement('style'); s.id = 'pcbE-css';
    s.textContent = '.pcbE{position:fixed;inset:3vh 3vw;z-index:10010;background:#0b1220;color:#e2e8f0;border:1px solid #334155;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;font:13px system-ui,sans-serif;overflow:hidden}'
      + '.pcbE header{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #1e293b;flex-wrap:wrap}.pcbE header b{font-size:15px}.pcbE .abas{display:flex;gap:4px;flex-wrap:wrap}.pcbE button,.pcbE select{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:7px;padding:4px 9px;cursor:pointer;font:inherit}.pcbE .abas button.on{background:#2563eb;border-color:#3b82f6}'
      + '.pcbE .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:6px 12px;border-bottom:1px solid #1e293b;font-size:12px}.pcbE .ctl label{display:inline-flex;gap:4px;align-items:center}.pcbE main{flex:1;display:flex;min-height:0}.pcbE .palco{flex:1.5;position:relative;background:#000;min-width:0;display:flex;align-items:center;justify-content:center}.pcbE .palco canvas{max-width:100%;max-height:100%}'
      + '.pcbE .txt{flex:1;overflow:auto;padding:10px 14px;line-height:1.5;min-width:260px;border-left:1px solid #1e293b}.pcbE .txt h4{margin:10px 0 4px;color:#93c5fd}.pcbE .txt p{margin:4px 0}@media (max-width:760px){.pcbE{inset:0;border-radius:0}.pcbE main{flex-direction:column}.pcbE .txt{border-left:0;border-top:1px solid #1e293b;max-height:40%}}';
    document.head.appendChild(s);
  }
  function estudo(opc) {
    const o = opc || {}; if (J) { J._parar(); J = null; } css();
    const st = { aba: o.aba || 'industria', t: 0, dt: 0, vel: 1, pausa: false, vista: '2d', temp: 40, agitar: true, prog: 0, defeito: '', semChumbo: false, v: 9, led: 'vermelho', ma: 15, diodo: true, m3: null };
    const el = document.createElement('div'); el.className = 'pcbE'; J = el;
    el.innerHTML = '<header><b>🔬 Modo estudo — como se faz uma placa de circuito</b><div class="abas">' + ABAS.map(([k, r]) => '<button data-aba="' + k + '">' + r + '</button>').join('') + '</div><span style="flex:1"></span><label style="font-size:12px"><input type="checkbox" data-a="voz"> 🔊 voz</label><button data-a="x" title="Fechar (Esc)">✕</button></header>'
      + '<div class="ctl"><label title="Velocidade da animação: à esquerda, câmera lenta; à direita, acelerado">Velocidade <input type="range" data-a="vel" min="-1.5" max="1" step="0.05" value="0"> <span data-v="vel">1×</span></label><button data-a="pausa" title="Pausar/continuar">⏸</button><label title="2D esquemático ou 3D com câmera livre (arraste gira, botão direito/Shift move, roda aproxima)">Vista <select data-a="vista"><option value="2d">2D</option><option value="3d">3D</option></select></label><span data-v3d style="display:inline-flex;gap:4px;flex-wrap:wrap"></span></div>'
      + '<div class="ctl" data-ctl2></div><main><div class="palco"><canvas width="900" height="460"></canvas></div><div class="txt"></div></main>';
    document.body.appendChild(el);
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), txt = el.querySelector('.txt'), ctl2 = el.querySelector('[data-ctl2]'), palco = el.querySelector('.palco');
    const falar = (h) => { try { if (!el.querySelector('[data-a="voz"]').checked || !window.speechSynthesis) return; speechSynthesis.cancel(); const d = document.createElement('div'); d.innerHTML = h; const u = new SpeechSynthesisUtterance(d.textContent.slice(0, 1200)); u.lang = 'pt-BR'; speechSynthesis.speak(u); } catch (e) { /* sem voz */ } };
    const v3d = el.querySelector('[data-v3d]');
    const botoes3D = () => { v3d.innerHTML = ''; if (!st.m3 || !st.m3.vistas) return; st.m3.vistas.forEach(([k, r]) => { const b = document.createElement('button'); b.textContent = r; b.title = 'Levar a câmera: ' + r; b.onclick = () => st.m3.irVista(k); v3d.appendChild(b); }); };
    const fechar3D = () => { if (st.m3) { try { st.m3.destruir(); } catch (e) { /* ignora */ } st.m3 = null; } cv.style.visibility = ''; if (v3d) v3d.innerHTML = ''; };
    const abrir3D = () => { fechar3D(); if (st.vista !== '3d' || !window.Mini3D) return; Mini3D.pronto().then(() => { if (J !== el || st.vista !== '3d' || st.m3) return; st.m3 = cena3D(palco, st); if (st.m3) { cv.style.visibility = 'hidden'; st.m3.aoMontar = botoes3D; botoes3D(); } }).catch(() => {}); };
    const opcoes = () => {
      ctl2.innerHTML = ''; const add = (html, fn) => { const l = document.createElement('label'); l.innerHTML = html; const i = l.querySelector('input,select'); if (i) i.oninput = i.onchange = () => fn(i.type === 'checkbox' ? i.checked : i.value); ctl2.appendChild(l); };
      if (st.aba === 'corrosao') { add('Temperatura <input type="range" min="20" max="60" step="1" value="' + st.temp + '"> <span>' + st.temp + ' °C</span>', (v) => { st.temp = +v; ctl2.querySelector('span').textContent = v + ' °C'; }); add('<input type="checkbox"' + (st.agitar ? ' checked' : '') + '> agitar a bandeja', (v) => { st.agitar = v; }); const b = document.createElement('button'); b.textContent = '↺ placa nova'; b.onclick = () => { st.prog = 0; }; ctl2.appendChild(b); }
      if (st.aba === 'solda') { add('Mostrar <select><option value="">junta boa</option><option value="fria">solda fria (mau contato)</option><option value="bolhas">bolhas / vazios</option><option value="ponte">ponte entre pads</option><option value="pouca">pouca solda</option></select>', (v) => { st.defeito = v; }); add('<input type="checkbox"> solda sem chumbo (SAC305)', (v) => { st.semChumbo = v; }); }
      if (st.aba === 'ligar') { add('Fonte <select><option value="3">2 pilhas AA (3 V)</option><option value="5">USB / fonte 5 V</option><option value="9" selected>bateria 9 V</option><option value="12">fonte 12 V</option></select>', (v) => { st.v = +v; }); add('LED <select><option>vermelho</option><option>verde</option><option>azul</option><option>branco</option></select>', (v) => { st.led = v; }); add('Corrente <input type="range" min="5" max="25" step="1" value="' + st.ma + '"> <span>' + st.ma + ' mA</span>', (v) => { st.ma = +v; ctl2.querySelector('span').textContent = v + ' mA'; }); add('<input type="checkbox"' + (st.diodo ? ' checked' : '') + '> diodo contra inversão', (v) => { st.diodo = v; }); }
      ctl2.hidden = !ctl2.children.length;
    };
    const aba = (k) => { st.aba = k; el.querySelectorAll('.abas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); Estudo320.guardarAba(txt, k, () => { txt.innerHTML = TXT[k]; }); Estudo320.guardarAba(ctl2, k, opcoes); falar(TXT[k]);   /* [375ª H] a aba volta como ficou (controles e texto) */  if (st.vista === '3d' && !st.m3) abrir3D(); };
    el.querySelectorAll('.abas button').forEach((b) => { b.onclick = () => { if (st.aba !== b.dataset.aba) aba(b.dataset.aba); }; });
    const vel = el.querySelector('[data-a="vel"]'); vel.oninput = () => { st.vel = Math.pow(10, +vel.value); el.querySelector('[data-v="vel"]').textContent = st.vel >= 1 ? fmt(st.vel, 1) + '×' : '1/' + fmt(1 / st.vel, 0) + '×'; };
    el.querySelector('[data-a="pausa"]').onclick = (e) => { st.pausa = !st.pausa; e.target.textContent = st.pausa ? '▶' : '⏸'; };
    el.querySelector('[data-a="vista"]').onchange = (e) => { st.vista = e.target.value; abrir3D(); };
    const tecla = (e) => { if (e.key === 'Escape' && J === el) { e.stopPropagation(); fechar(); } }; document.addEventListener('keydown', tecla, true);
    const fechar = () => { el._parar(); };
    el.querySelector('[data-a="x"]').onclick = fechar;
    let raf = 0, t0 = performance.now();
    const laco = () => { if (J !== el) return; const ag = performance.now(), dtR = Math.min(0.1, (ag - t0) / 1000); t0 = ag; st.dt = st.pausa ? 0 : dtR * st.vel; st.t += st.dt; if (st.m3) { if (st.aba === 'corrosao') quadro2D(st._gp || (st._gp = document.createElement('canvas').getContext('2d')), 10, 10, st); st.m3.atualizar(); } else quadro2D(g, cv.width, cv.height, st); raf = requestAnimationFrame(laco); };
    el._parar = () => { cancelAnimationFrame(raf); fechar3D(); document.removeEventListener('keydown', tecla, true); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } el.remove(); if (J === el) J = null; };
    aba(st.aba); raf = requestAnimationFrame(laco);
    return el;
  }
  function instalar() {
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    const lista = ABAS.map(([k, r]) => ({ rotulo: r, titulo: 'Como se faz uma placa de circuito — ' + r, abrir: () => estudo({ aba: k }) }));
    ['placa-circuito', 'pcb-montada'].forEach((t) => { const ant = (window.ObjDocsEstudos[t] || []).filter((x) => !x._pcb323); lista.forEach((x) => { x._pcb323 = true; }); window.ObjDocsEstudos[t] = lista.concat(ant); });
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) return false;
    ['placa-circuito', 'pcb-montada'].forEach((t) => { const d = D[t] || (D[t] = { r: 'Placa de circuito.' }); if (d._pcb323) return; d._pcb323 = true; d.m = (d.m || '') + ' Fabricação: laminado FR-1/FR-4 com cobre de 35 µm; na indústria, furação, metalização, fotorresiste + UV, corrosão, máscara de solda, serigrafia, HASL/ENIG; em casa, limpeza (lixa 400–600 + álcool isopropílico, teste da água), transferência térmica do toner (ferro 3–5 min), corrosão com percloreto de ferro (~200–250 g/500 ml, 40–45 °C, agitar, 10–20 min; FeCl₃ + Cu → FeCl₂ + CuCl), furação 0,8/1,0/1,2 mm, estanhagem; solda a 320–350 °C (com chumbo) ou 350–380 °C (sem chumbo), 2–4 s, filete côncavo e brilhante; ligação em bateria/fonte com polaridade, fusível, limite de corrente e R = (V − Vf)/I para LED. 🔬 Modo estudo com 2D e 3D.'; });
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 700); setTimeout(() => clearInterval(t), 30000); }
  window.PlacaFabricacao = { estudo, ABAS, TXT };
})();
