/* =====================================================================================================================
 * js/objetos/od-teatro.js — [233ª rodada, 12/10/2026] ÓPERA E TEATROS (window.MetropolisTheaterAndOperaEngine).
 *
 * Pedido: "deve ter toda a ambientação, alguém apaga as luzes e fica iluminado apenas o palco. A acústica do ambiente é propícia para as
 * encenações e concertos. Baseie-se na 'Ópera de Paris' e 'Teatro de Cólon' para construção da arquitetura predial no exterior e interior.
 * Ornamentações, tapetes, desenhos, escadarias, luminárias, hall de entrada, paredes, passagens, palco, cortina." (+ prompt-IA ópera e teatro:
 * orquestra robô semanal com maestro e música de domínio público, peça diária às 20h com atores robôs e voz sintetizada, luz do palco por ato,
 * cartazes dinâmicos (CanvasTexture), banheiros, climatização, portas de vidro automáticas, plateia em declive, camarotes, interior só com a
 * câmera dentro). Pesquisa: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 46).
 *
 * TIPOS (cada um um objeto à parte):
 *   opera-garnier       ópera inspirada no Palais Garnier (Charles Garnier, 1875): arcada de 7 arcos, loggia com colunas geminadas,
 *                       ático com grupos dourados, cúpula de cobre (verde) sobre a sala, frontão da caixa cênica com estátua dourada com lira,
 *                       rotundas laterais; dentro: vestíbulo, GRANDE ESCADARIA de mármore em 3 lances com candelabros, galerias, foyer,
 *                       sala em FERRADURA (plateia em declive + 4 ordens de camarotes), lustre central de cristal, teto pintado, boca de cena
 *                       dourada com lambrequim, cortina de veludo vermelho, fosso da orquestra, palco com coxias, varas e refletores.
 *   teatro-colon        teatro lírico inspirado no Teatro Colón (Buenos Aires, 1908): pórtico com colunas e balcão, fachada eclética com
 *                       janelas de frontão, telhados mansarda de ardósia com lucarnas; sala em ferradura de 7 níveis (plateia + 6 ordens).
 *   teatro-municipal    teatro municipal de palco italiano (pórtico de 4 colunas com frontão e cúpula central; 3 ordens de camarotes).
 *   teatro-elisabetano  "O de madeira" (como o Globe, 1599): 20 lados, 3 galerias de enxaimel, cobertura de palha, pátio aberto e palco de
 *                       impulso com o "céu" sobre 2 colunas e a casa dos atores (2 portas e balcão).
 *   teatro-arena        teatro de arena: palco central e arquibancadas nos 4 lados, grelha de iluminação, saguão envidraçado.
 *   teatro-black-box    caixa-preta: sala negra flexível com arquibancada retrátil e grelha técnica.
 *   teatro-anfiteatro   anfiteatro grego ao ar livre: cávea semicircular em degraus, orquestra circular, proscênio e skené.
 * FUNCIONAMENTO
 *   • Programação: todo dia às 20h uma peça (domínio público: Hamlet, Romeu e Julieta, Macbeth — Shakespeare; O Juiz de Paz da Roça —
 *     Martins Pena; Auto da Barca do Inferno — Gil Vicente; falas em português resumidas/adaptadas); aos sábados às 20h o CONCERTO da orquestra
 *     robô (Beethoven, Mozart, Petzold/Bach, Pachelbel — arranjos próprios para cordas, madeiras, metais e tímpanos).
 *   • Espetáculo: 3 sinais (campainha) → as luzes da plateia se apagam (os materiais da sala escurecem e o lustre apaga) e só o palco fica
 *     iluminado (refletores com a cor do ato) → a cortina abre (tween) → atores robôs (Humanoide) andam até as marcações e falam (voz
 *     sintetizada pt-BR, legenda na tela) / músicos robôs sentados tocam e o maestro rege no andamento → a cortina fecha → aplausos → as luzes
 *     acendem. Acústica: ConvolverNode com resposta ao impulso sintética (TR60 ≈ 1,4 s no teatro, 1,9 s na ópera).
 *   • Cartazes e folhetos (CanvasTexture) na fachada e no vestíbulo com a próxima atração. Portas de vidro automáticas (abrem com a
 *     aproximação). Banheiros, bilheteria, chapelaria, climatização (difusores e casas de máquinas na cobertura).
 *   • Desempenho: o INTERIOR das salas italianas só existe com a câmera dentro (ou chegando à entrada) e é descartado 1 s depois de sair
 *     (geometrias, materiais próprios, luzes, robôs). Plateia e lustre são InstancedMesh. Estruturas (paredes, pisos, rampas) para colisão.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const AM = () => window.UnifiedAudioManager || window.AudioManager;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TM = () => window.TimeManager;

  /* ═════════════════════════════ REPERTÓRIO ═════════════════════════════ */
  const PECAS = [
    { id: 'hamlet', titulo: 'Hamlet', autor: 'William Shakespeare (c. 1600)', elenco: [['Hamlet', 0x111827, 0.95], ['Horácio', 0x1e3a8a, 1.05], ['Fantasma', 0xcbd5e1, 0.55], ['Ofélia', 0xe9d5ff, 1.4], ['Cláudio', 0x7f1d1d, 0.8]], atos: [
      { nome: 'Ato I — As muralhas de Elsinore, à meia-noite', cen: 'castelo', luz: 0x7f9cff, int: 0.7, falas: [[1, 'Lá vem ele outra vez! Olhai, meu senhor.'], [0, 'Anjos e ministros da graça, defendei-nos! Fala, espírito: o que queres de mim?'], [2, 'Sou o espírito de teu pai. Se algum dia me amaste, vinga o meu assassinato, tão vil e desnaturado.'], [0, 'Assassinato?'], [2, 'A serpente que tirou a vida de teu pai agora usa a coroa dele. Adeus, adeus. Lembra-te de mim.'], [0, 'Lembrar-me de ti? Sim, pobre fantasma, enquanto a memória tiver lugar neste mundo confuso.']] },
      { nome: 'Ato III — Um salão do castelo', cen: 'salao', luz: 0xffd8a8, int: 1, falas: [[0, 'Ser ou não ser, eis a questão. Será mais nobre suportar as pedradas e flechas da fortuna ultrajante, ou pegar em armas contra um mar de aflições e, enfrentando-as, dar-lhes fim?'], [0, 'Morrer, dormir. Dormir, talvez sonhar. Aí está o obstáculo.'], [3, 'Meu senhor, como tendes passado estes dias?'], [0, 'Bem, muito bem. Vai para um convento, Ofélia.'], [4, 'O amor não guia esse rapaz. Algo em sua alma está chocando a melancolia. Ele irá para a Inglaterra.']] },
      { nome: 'Ato V — O duelo', cen: 'salao', luz: 0xff5a4a, int: 1.1, falas: [[4, 'Bebei à saúde de Hamlet!'], [0, 'Aqui, rei maldito: bebe tu esta poção!'], [1, 'Boa noite, doce príncipe. Que revoadas de anjos te cantem até o teu repouso.'], [0, 'O resto é silêncio.']] }] },
    { id: 'romeu', titulo: 'Romeu e Julieta', autor: 'William Shakespeare (c. 1595)', elenco: [['Romeu', 0x1d4ed8, 1.0], ['Julieta', 0xf9a8d4, 1.45], ['Ama', 0x92400e, 1.2], ['Frei Lourenço', 0x78350f, 0.75]], atos: [
      { nome: 'Ato II — O jardim dos Capuleto, sob o balcão', cen: 'jardim', luz: 0x8fa8ff, int: 0.8, falas: [[0, 'Mas que luz é aquela que irrompe da janela? É o oriente, e Julieta é o sol!'], [1, 'Ó Romeu, Romeu, por que és tu Romeu? Renega teu pai e recusa o teu nome.'], [0, 'Chama-me apenas de amor, e serei batizado de novo.'], [1, 'O que há num nome? Aquilo que chamamos rosa, com qualquer outro nome, teria o mesmo perfume.'], [2, 'Senhora! Senhora!'], [1, 'Boa noite, boa noite! Partir é uma dor tão doce que eu diria boa noite até o amanhecer.']] },
      { nome: 'Ato II — A cela de Frei Lourenço', cen: 'salao', luz: 0xffe0b0, int: 1, falas: [[3, 'Esses prazeres violentos têm fins violentos. Amai com moderação: assim é o amor que dura.'], [0, 'Venha a tristeza que vier, não pesará mais que um minuto de alegria ao lado dela.']] },
      { nome: 'Ato V — O túmulo', cen: 'tumulo', luz: 0x5a6ab0, int: 0.6, falas: [[0, 'Aqui ficarei. Olhos, olhai pela última vez. Braços, dai o vosso último abraço.'], [1, 'Um punhal! Feliz punhal, aqui é a tua bainha.'], [3, 'Nunca houve história de maior dor do que esta, de Julieta e seu Romeu.']] }] },
    { id: 'macbeth', titulo: 'Macbeth', autor: 'William Shakespeare (c. 1606)', elenco: [['Macbeth', 0x365314, 0.85], ['Lady Macbeth', 0x581c87, 1.2], ['Bruxas', 0x4b5563, 1.6], ['Banquo', 0x1e40af, 1.0]], atos: [
      { nome: 'Ato I — Uma charneca deserta, entre trovões', cen: 'charneca', luz: 0x50ff90, int: 0.6, falas: [[2, 'O belo é feio e o feio é belo. Pairemos pela névoa e pelo ar imundo.'], [2, 'Salve, Macbeth! Salve, tu que serás rei!'], [3, 'Bom senhor, por que estremeces diante de coisas que soam tão bem?'], [0, 'Se o acaso quiser me fazer rei, o acaso pode me coroar sem que eu me mova.']] },
      { nome: 'Ato II — O castelo de Macbeth, à noite', cen: 'castelo', luz: 0xff9060, int: 0.8, falas: [[1, 'Vinde, espíritos, e enchei-me da cabeça aos pés da mais terrível crueldade!'], [0, 'É um punhal o que vejo diante de mim, com o cabo voltado para a minha mão?'], [1, 'Um pouco de água nos lava deste ato.']] },
      { nome: 'Ato V — Dunsinane', cen: 'castelo', luz: 0xff4040, int: 1, falas: [[0, 'Amanhã, e amanhã, e amanhã, rastejam a passos curtos, dia após dia, até a última sílaba do tempo.'], [0, 'A vida é só uma sombra que caminha, um pobre ator que se agita por uma hora no palco e depois não é mais ouvido.']] }] },
    { id: 'juiz', titulo: 'O Juiz de Paz da Roça', autor: 'Martins Pena (1838)', elenco: [['Juiz', 0x854d0e, 0.8], ['Escrivão', 0x334155, 1.0], ['Manuel João', 0x166534, 0.9], ['Aninha', 0xfda4af, 1.45], ['José', 0x1e40af, 1.05]], atos: [
      { nome: 'Cena I — Uma casa na roça', cen: 'roca', luz: 0xffe4a0, int: 1, falas: [[3, 'Ai, como custa viver na roça! Quando é que o José vai me levar para a Corte?'], [4, 'Aninha, na Corte tem teatro, tem ópera, tem passeio público. Vamos casar e ir embora!'], [2, 'Já para dentro, menina! E tu, rapaz, some daqui, que o juiz de paz quer te mandar para a guerra.']] },
      { nome: 'Cena II — A sala de audiências do juiz', cen: 'roca', luz: 0xfff0c0, int: 1.1, falas: [[0, 'Está aberta a audiência! Senhor escrivão, leia as petições.'], [1, 'Diz Francisco que o porco do vizinho comeu toda a sua plantação de batatas.'], [0, 'Pois o vizinho paga as batatas com o porco, e está resolvida a questão!'], [0, 'Está fechada a audiência. Agora vamos todos dançar!']] }] },
    { id: 'barca', titulo: 'Auto da Barca do Inferno', autor: 'Gil Vicente (1517)', elenco: [['Diabo', 0x991b1b, 0.6], ['Anjo', 0xf8fafc, 1.35], ['Fidalgo', 0x6b21a8, 0.9], ['Onzeneiro', 0x713f12, 0.95], ['Parvo', 0x65a30d, 1.3]], atos: [
      { nome: 'O cais, entre a barca do Inferno e a barca da Glória', cen: 'cais', luz: 0xff8a50, int: 1, falas: [[0, 'À barca, à barca, ó gente! Que temos gentil maré!'], [2, 'Para onde vai esta barca?'], [0, 'Para a ilha perdida, senhor, e embarcais agora mesmo.'], [2, 'Pois eu vou para a outra, a do Paraíso.'], [1, 'Aqui não embarcais: deixastes a vida em tirania e soberba.'], [3, 'Trago aqui o meu bolsão de dinheiro para pagar a passagem!'], [0, 'Pois entrai, que o dinheiro não passa para lá!'], [4, 'Eu não sou ninguém, um coitado, mas nunca fiz mal a ninguém.'], [1, 'Tu, que não erraste por malícia, espera um pouco e virás conosco.']] }] },
  ];
  /* acordes (notas MIDI) e peças de concerto: melodia [tempo em semínimas, nota, duração] + harmonia [tempo, acorde, duração] */
  const AC = { D: [50, 54, 57], A: [45, 49, 52], G: [43, 47, 50], Bm: [47, 50, 54], 'F#m': [42, 45, 49], Em: [40, 43, 47], C: [48, 52, 55], Am: [45, 48, 52], E: [40, 44, 47], A7: [45, 49, 55] };
  const seq = (txt) => txt.trim().split(/\s+/).map((t) => t.split(':').map((v, i) => (i === 1 && isNaN(+v) ? v : +v)));
  const OBRAS = {
    ode: { titulo: 'Ode à Alegria (9ª Sinfonia)', compositor: 'Ludwig van Beethoven (1824)', bpm: 108, mel: seq('0:66:1 1:66:1 2:67:1 3:69:1 4:69:1 5:67:1 6:66:1 7:64:1 8:62:1 9:62:1 10:64:1 11:66:1 12:66:1.5 13.5:64:0.5 14:64:2 16:66:1 17:66:1 18:67:1 19:69:1 20:69:1 21:67:1 22:66:1 23:64:1 24:62:1 25:62:1 26:64:1 27:66:1 28:64:1.5 29.5:62:0.5 30:62:2 32:64:1 33:64:1 34:66:1 35:62:1 36:64:1 37:66:0.5 37.5:67:0.5 38:66:1 39:62:1 40:64:1 41:66:0.5 41.5:67:0.5 42:66:1 43:64:1 44:62:1 45:64:1 46:57:2 48:66:1 49:66:1 50:67:1 51:69:1 52:69:1 53:67:1 54:66:1 55:64:1 56:62:1 57:62:1 58:64:1 59:66:1 60:64:1.5 61.5:62:0.5 62:62:2'), har: seq('0:D:4 4:A:4 8:D:4 12:A:4 16:D:4 20:A:4 24:D:4 28:A:2 30:D:2 32:A:4 36:D:2 38:A:2 40:A:4 44:D:2 46:A:2 48:D:4 52:A:4 56:D:4 60:A:2 62:D:2') },
    nachtmusik: { titulo: 'Eine kleine Nachtmusik — Allegro (tema)', compositor: 'Wolfgang Amadeus Mozart (1787)', bpm: 132, mel: seq('0:67:1 1.5:62:0.5 2:67:1 3.5:62:0.5 4:67:0.5 4.5:62:0.5 5:67:0.5 5.5:71:0.5 6:74:2 8:72:1 9.5:69:0.5 10:72:1 11.5:69:0.5 12:72:0.5 12.5:69:0.5 13:66:0.5 13.5:69:0.5 14:62:2 16:67:1 17:67:0.5 17.5:71:0.5 18:69:0.5 18.5:67:0.5 19:67:1 20:66:1 21:66:0.5 21.5:69:0.5 22:72:0.5 22.5:66:0.5 23:69:1 24:67:2 26:71:1 27:74:1 28:67:4'), har: seq('0:G:8 8:D:8 16:G:4 20:D:4 24:G:4 28:G:4') },
    minueto: { titulo: 'Minueto em Sol Maior', compositor: 'Christian Petzold (c. 1725, caderno de Anna Magdalena Bach)', bpm: 120, mel: seq('0:74:1 1:67:0.5 1.5:69:0.5 2:71:0.5 2.5:72:0.5 3:74:1 4:67:1 5:67:1 6:76:1 7:72:0.5 7.5:74:0.5 8:76:0.5 8.5:78:0.5 9:79:1 10:67:1 11:67:1 12:72:1 13:74:0.5 13.5:72:0.5 14:71:0.5 14.5:69:0.5 15:71:1 16:72:0.5 16.5:71:0.5 17:69:0.5 17.5:67:0.5 18:66:1 19:67:0.5 19.5:69:0.5 20:71:0.5 20.5:67:0.5 21:69:3 24:74:1 25:67:0.5 25.5:69:0.5 26:71:0.5 26.5:72:0.5 27:74:1 28:67:1 29:67:1 30:76:1 31:72:0.5 31.5:74:0.5 32:76:0.5 32.5:78:0.5 33:79:1 34:67:1 35:67:1 36:72:1 37:74:0.5 37.5:72:0.5 38:71:0.5 38.5:69:0.5 39:71:1 40:72:0.5 40.5:71:0.5 41:69:0.5 41.5:67:0.5 42:69:1 43:71:0.5 43.5:69:0.5 44:67:0.5 44.5:66:0.5 45:67:3'), har: seq('0:G:3 3:G:3 6:C:3 9:G:3 12:Am:3 15:G:3 18:D:3 21:D:3 24:G:3 27:G:3 30:C:3 33:G:3 36:Am:3 39:G:3 42:D:3 45:G:3') },
    canone: { titulo: 'Cânone em Ré', compositor: 'Johann Pachelbel (c. 1680)', bpm: 66, mel: seq('16:78:2 18:76:2 20:74:2 22:73:2 24:71:2 26:69:2 28:71:2 30:73:2 32:74:1 33:73:1 34:71:1 35:69:1 36:67:1 37:66:1 38:67:1 39:64:1 40:62:1 41:66:1 42:69:1 43:67:1 44:66:1 45:62:1 46:66:1 47:64:1'), har: seq('0:D:2 2:A:2 4:Bm:2 6:F#m:2 8:G:2 10:D:2 12:G:2 14:A:2 16:D:2 18:A:2 20:Bm:2 22:F#m:2 24:G:2 26:D:2 28:G:2 30:A:2 32:D:2 34:A:2 36:Bm:2 38:F#m:2 40:G:2 42:D:2 44:G:2 46:A:2 48:D:4') },
  };
  const CONCERTOS = [['ode', 'minueto', 'canone'], ['nachtmusik', 'canone', 'ode'], ['minueto', 'nachtmusik', 'ode']];

  /** Evento do dia `dia` (0–364) e dia da semana `sem` (0 = domingo). */
  function eventoDoDia(dia, sem) { if (sem === 6) { const k = Math.floor(dia / 7) % CONCERTOS.length; return { tipo: 'concerto', titulo: 'Concerto da Orquestra Robô', obras: CONCERTOS[k], hora: 20 }; } const p = PECAS[dia % PECAS.length]; return { tipo: 'peca', titulo: p.titulo, autor: p.autor, peca: p.id, hora: 20 }; }
  function agora() { const T = TM(); const h = T && T.hora ? T.hora() : new Date().getHours() + new Date().getMinutes() / 60, dia = T && T.diaDoAno ? T.diaDoAno() : 1, sem = T && T.diaDaSemana ? T.diaDaSemana() : new Date().getDay(); return { h, dia, sem }; }
  /** Próximo evento (para cartazes, rádio/TV e buscador): { titulo, quando, tipo } */
  function proximo() { const a = agora(); let d = a.dia, s = a.sem, k = 0; if (a.h >= 21.5) { d++; s = (s + 1) % 7; k = 1; } const e = eventoDoDia(d, s); return Object.assign({}, e, { quando: (k ? 'amanhã' : 'hoje') + ' às ' + e.hora + 'h', dia: d }); }
  const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function semana() { const a = agora(), out = []; for (let i = 0; i < 7; i++) { const e = eventoDoDia(a.dia + i, (a.sem + i) % 7); out.push(Object.assign({ rotulo: i === 0 ? 'hoje' : i === 1 ? 'amanhã' : SEMANA[(a.sem + i) % 7] }, e)); } return out; }

  /* ═════════════════════════════ SOM: instrumentos, acústica, campainha, aplausos ═════════════════════════════ */
  const Som = {
    ir(ctx, tr) { const n = Math.floor(ctx.sampleRate * tr * 1.1), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.exp(-6.9 * t / tr) * (t < 0.012 ? t / 0.012 : 1); } [0.017, 0.029, 0.041, 0.063].forEach((t, k) => { const j = Math.floor(t * ctx.sampleRate) + c * 37; if (j < n) d[j] += (0.6 - k * 0.12) * (c ? -1 : 1); }); } return b; },
    /** cadeia: entrada → (seco + convolução) → destino. Devolve o nó de entrada. */
    sala(ctx, dest, tr) { const ent = ctx.createGain(), seco = ctx.createGain(), mol = ctx.createGain(), cv = ctx.createConvolver(); cv.buffer = Som.ir(ctx, tr); seco.gain.value = 0.75; mol.gain.value = 0.42; ent.connect(seco); ent.connect(cv); cv.connect(mol); seco.connect(dest); mol.connect(dest); return { ent, cv }; },
    nota(ctx, dest, inst, m, t, dur, vel) {
      vel = vel == null ? 0.7 : vel; const f = 440 * Math.pow(2, (m - 69) / 12), g = ctx.createGain(), fim = t + dur + 0.5; g.connect(dest); g.gain.setValueAtTime(0.0001, t);
      const osc = (tipo, fr, det) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = fr; if (det) o.detune.value = det; o.start(t); o.stop(fim); return o; };
      if (inst === 'cordas') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 4 + 500); lp.connect(g); const a = osc('sawtooth', f, -5), b = osc('sawtooth', f, 6), lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.3; lg.gain.value = f * 0.004; lfo.connect(lg); lg.connect(a.frequency); lg.connect(b.frequency); lfo.start(t + 0.2); lfo.stop(fim); a.connect(lp); b.connect(lp); g.gain.linearRampToValueAtTime(0.06 * vel, t + 0.09); g.gain.setTargetAtTime(0.045 * vel, t + 0.12, 0.2); g.gain.setTargetAtTime(0, t + dur, 0.12); }
      else if (inst === 'madeiras') { const a = osc('triangle', f), b = osc('sine', f * 2); const bg = ctx.createGain(); bg.gain.value = 0.25; b.connect(bg); bg.connect(g); a.connect(g); g.gain.linearRampToValueAtTime(0.07 * vel, t + 0.05); g.gain.setTargetAtTime(0.055 * vel, t + 0.06, 0.15); g.gain.setTargetAtTime(0, t + dur, 0.07); }
      else if (inst === 'metais') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 5, t + 0.08); lp.frequency.setTargetAtTime(f * 3, t + 0.1, 0.2); lp.connect(g); osc('sawtooth', f).connect(lp); g.gain.linearRampToValueAtTime(0.045 * vel, t + 0.06); g.gain.setTargetAtTime(0.035 * vel, t + 0.08, 0.3); g.gain.setTargetAtTime(0, t + dur, 0.15); }
      else if (inst === 'timpano') { const o = osc('sine', f * 1.5); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); o.connect(g); g.gain.linearRampToValueAtTime(0.35 * vel, t + 0.005); g.gain.setTargetAtTime(0, t + 0.01, 0.45); const nz = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), ng = ctx.createGain(); nz.buffer = Som.ruido(ctx); lp.type = 'lowpass'; lp.frequency.value = 600; ng.gain.setValueAtTime(0.4 * vel, t); ng.gain.setTargetAtTime(0, t, 0.05); nz.connect(lp); lp.connect(ng); ng.connect(dest); nz.start(t); nz.stop(t + 0.3); }
      else if (inst === 'piano' && window.PianoSynth) { const ctxT = ctx.currentTime; const v = PianoSynth.voz(ctx, dest, m, vel, { atraso: Math.max(0, t - ctxT) }); setTimeout(() => v.soltar(), (t - ctxT + dur) * 1000); }
    },
    _rb: new WeakMap(),
    ruido(ctx) { let b = Som._rb.get(ctx); if (b) return b; b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; Som._rb.set(ctx, b); return b; },
    campainha(ctx, dest, t) { [1, 2.76, 5.4].forEach((k, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880 * k; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08 / (i + 1), t + 0.005); g.gain.setTargetAtTime(0, t + 0.01, 0.5 / (i + 1)); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 2.5); }); },
    aplausos(ctx, dest, t, dur) { const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); n.buffer = Som.ruido(ctx); n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6; lfo.type = 'square'; lfo.frequency.value = 11; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(am.gain); am.gain.value = 0.65; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 1.2); g.gain.setValueAtTime(0.35, t + dur - 1.5); g.gain.linearRampToValueAtTime(0.0001, t + dur); n.connect(bp); bp.connect(am); am.connect(g); g.connect(dest); n.start(t); n.stop(t + dur + 0.1); lfo.start(t); lfo.stop(t + dur + 0.1); },
  };
  /** Divide uma obra em naipes (partes por instrumento) — arranjo automático a partir da melodia e da harmonia. */
  function arranjo(ob) {
    const P = { violinos1: [], violinos2: [], violas: [], violoncelos: [], contrabaixos: [], flautas: [], trompas: [], timpanos: [] }, fim = Math.max(...ob.mel.map((n) => n[0] + n[2]), ...ob.har.map((h) => h[0] + h[2]));
    const acordeEm = (b) => { const h = ob.har.filter((x) => x[0] <= b + 1e-6 && x[0] + x[2] > b + 1e-6)[0]; return h ? AC[h[1]] : null; };
    ob.mel.forEach(([b, m, d]) => { P.violinos1.push([b, m + 12, d]); const ac = acordeEm(b); if (ac) { let best = null; for (let o = 0; o < 4; o++) ac.forEach((n) => { const nn = n + o * 12; if (nn < m + 12 - 2 && (best == null || nn > best)) best = nn; }); if (best != null) P.violinos2.push([b, best, d]); } if (b >= fim / 2) P.flautas.push([b, m + 24, d]); });
    ob.har.forEach(([b, nome, d]) => { const ac = AC[nome]; P.violas.push([b, ac[1] + 12, d]); P.violoncelos.push([b, ac[0], Math.min(d, 2)]); if (d > 2) P.violoncelos.push([b + 2, ac[0], d - 2]); P.contrabaixos.push([b, ac[0] - 12, d]); P.trompas.push([b, ac[2], d]); if (nome === 'D' || nome === 'A' || nome === 'G') P.timpanos.push([b, (nome === 'A' ? 45 : nome === 'G' ? 43 : 50) - 12, 0.5]); });
    P.timpanos = P.timpanos.filter((x, i) => i % 2 === 0); return { partes: P, fim, bpm: ob.bpm };
  }
  const INST = { violinos1: 'cordas', violinos2: 'cordas', violas: 'cordas', violoncelos: 'cordas', contrabaixos: 'cordas', flautas: 'madeiras', trompas: 'metais', timpanos: 'timpano' };

  /* ═════════════════════════════ TIPOS E LAYOUT ═════════════════════════════ */
  const TIPOS = {
    'opera-garnier': { rot: 'Ópera (inspirada no Palais Garnier, Paris)', fam: 'italiano', estilo: 'garnier', W: 64, D: 112, Hf: 30, Ha: 22, R: 14, Ls: 9, niveis: 4, pW: 16, pH: 13, pD: 26, torreH: 46, domo: { r: 16, h: 8 }, foyerD: 30, vestD: 10, tr: 1.9 },
    'teatro-colon': { rot: 'Teatro lírico (inspirado no Teatro Colón, Buenos Aires)', fam: 'italiano', estilo: 'colon', W: 58, D: 106, Hf: 26, Ha: 28, R: 16, Ls: 10, niveis: 6, pW: 18, pH: 14, pD: 30, torreH: 42, domo: null, foyerD: 24, vestD: 8, tr: 1.8 },
    'teatro-municipal': { rot: 'Teatro municipal (palco italiano)', fam: 'italiano', estilo: 'municipal', W: 36, D: 64, Hf: 20, Ha: 16, R: 9, Ls: 6, niveis: 3, pW: 12, pH: 9, pD: 16, torreH: 28, domo: { r: 7, h: 5 }, foyerD: 14, vestD: 6, tr: 1.4 },
    'teatro-elisabetano': { rot: 'Teatro elisabetano (palco de impulso, como o Globe)', fam: 'elisabetano', W: 32, D: 32, H: 12, tr: 1.0 },
    'teatro-arena': { rot: 'Teatro de arena (palco central)', fam: 'arena', W: 40, D: 44, H: 14, tr: 1.2 },
    'teatro-black-box': { rot: 'Teatro caixa-preta (black box, sala flexível)', fam: 'blackbox', W: 24, D: 28, H: 10, tr: 0.8 },
    'teatro-anfiteatro': { rot: 'Anfiteatro grego (ao ar livre)', fam: 'anfiteatro', W: 64, D: 46, H: 10, tr: 0.9 },
  };
  function layout(tipo) {
    const t = TIPOS[tipo], L = Object.assign({ tipo }, t);
    if (t.fam === 'italiano') {
      L.yP = 1.2; L.yPal = L.yP + 1.1; L.zF = t.D / 2; L.zV = L.zF - t.vestD; L.zFo = L.zV - t.foyerD; L.zab = L.zFo - 2; L.zac = L.zab - t.R - 4.2; L.zpf = L.zac - t.Ls; L.zp = L.zpf - 3.5; L.zsb = L.zp - t.pD; L.zF0 = L.zab + 2;
      L.tier = cl((t.Ha - 5.5) / t.niveis, 2.7, 3.4); L.yTier = (i) => L.yP + 1.0 + 3.0 + i * L.tier; L.yTeto = L.yP + t.Ha; L.Wt = Math.min(t.W - 2, t.pW + 20); L.Wb = t.W * 0.86;
      L.palco = { x: 0, z: L.zp - 5.5, y: L.yPal, w: t.pW - 2, d: 8, rumo: 0, cortina: true };
      L.zfu = L.zac + t.R; L.rake = (z) => L.yP + 1.0 * cl((z - L.zpf) / (L.zfu - L.zpf), 0, 1);
    } else if (t.fam === 'elisabetano') { L.palco = { x: 0, z: -5, y: 1.5, w: 11, d: 7, rumo: 0 }; }
    else if (t.fam === 'arena') { L.palco = { x: 0, z: -2, y: 0.6, w: 9, d: 9, rumo: 0, central: true }; }
    else if (t.fam === 'blackbox') { L.palco = { x: 0, z: -6, y: 0.3, w: 12, d: 6, rumo: 0 }; }
    else { L.palco = { x: 0, z: -13, y: 1.4, w: 16, d: 4.5, rumo: 0 }; }
    return L;
  }
  const _L = {}; const LAY = (tipo) => _L[tipo] || (_L[tipo] = layout(tipo));

  /* ═════════════════════════════ GEOMETRIA AUXILIAR ═════════════════════════════ */
  function coluna(P, x, y0, z, h, r, fuste, cap) { P.cil(r * 1.35, r * 1.4, r * 0.5, x, y0 + r * 0.25, z, cap, { seg: 14 }); P.toro(r * 1.05, r * 0.18, x, y0 + r * 0.6, z, cap, { rx: Math.PI / 2, seg: 16, segT: 6 }); P.cil(r * 0.86, r, h - r * 1.9, x, y0 + r * 0.7 + (h - r * 1.9) / 2, z, fuste, { seg: 16 }); P.cil(r * 1.3, r * 0.88, r * 0.9, x, y0 + h - r * 0.75, z, cap, { seg: 14 }); P.caixa(r * 2.9, r * 0.32, r * 2.9, x, y0 + h - r * 0.16, z, cap); }
  function estatua(P, x, y, z, h, mat, lira) { const s = h / 2.2; P.torno([[0, 0], [0.42 * s, 0], [0.38 * s, 0.25 * s], [0.3 * s, 1.0 * s], [0.24 * s, 1.45 * s], [0.18 * s, 1.6 * s], [0, 1.65 * s]], x, y, z, mat, { seg: 12 }); P.esfera(0.15 * s, x, y + 1.82 * s, z, mat, { seg: 10, segV: 8 }); P.caixa(0.09 * s, 0.75 * s, 0.09 * s, x - 0.3 * s, y + 1.75 * s, z, mat, { rz: 0.5 }); P.caixa(0.09 * s, 0.75 * s, 0.09 * s, x + 0.3 * s, y + 1.75 * s, z, mat, { rz: -0.5 }); if (lira) P.toro(0.28 * s, 0.035 * s, x, y + 2.25 * s, z + 0.1, mat, { arco: Math.PI * 1.3, rz: -0.65 * Math.PI, seg: 14 }); }
  function balaustrada(P, x0, x1, y, z, mat, eixo) { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.32)); for (let i = 0; i <= n; i++) { const t = x0 + (x1 - x0) * i / n; if (eixo === 'z') P.torno([[0, 0], [0.07, 0], [0.09, 0.25], [0.05, 0.55], [0.08, 0.8], [0, 0.85]], x0 === x1 ? x0 : t, y, z, mat, { seg: 8 }); else P.torno([[0, 0], [0.07, 0], [0.09, 0.25], [0.05, 0.55], [0.08, 0.8], [0, 0.85]], t, y, z, mat, { seg: 8 }); } P.caixa(Math.abs(x1 - x0) + 0.2, 0.12, 0.26, (x0 + x1) / 2, y + 0.9, z, mat); }
  function balZ(P, x, z0, z1, y, mat) { const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 0.32)); for (let i = 0; i <= n; i++) P.torno([[0, 0], [0.07, 0], [0.09, 0.25], [0.05, 0.55], [0.08, 0.8], [0, 0.85]], x, y, z0 + (z1 - z0) * i / n, mat, { seg: 8 }); P.caixa(0.26, 0.12, Math.abs(z1 - z0) + 0.2, x, y + 0.9, (z0 + z1) / 2, mat); }
  /** parede no plano XY (fachada) com vãos em arco: arcos = [{ x, w, h }] (h até o topo do arco, a partir de y0). */
  function paredeArcos(P, T, x0, x1, y0, y1, z, esp, arcos, mat) {
    const s = new T.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath();
    arcos.forEach((a) => { const h = new T.Path(), r = a.w / 2, yb = y0 + (a.base || 0), yt = y0 + a.h - r; h.moveTo(a.x - r, yb); h.lineTo(a.x - r, yt); h.absarc(a.x, yt, r, Math.PI, 0, true); h.lineTo(a.x + r, yb); h.closePath(); s.holes.push(h); });
    P.extrudar(s, esp, 0, 0, z, mat, { curva: 8 });
  }
  function janelas(P, x0, x1, y, z, n, w, h, vidro, mold, lado) { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; if (lado) { P.caixa(0.12, h, w, z, y, x, vidro); P.caixa(0.2, 0.18, w + 0.4, z, y + h / 2 + 0.12, x, mold); } else { P.caixa(w, h, 0.12, x, y, z, vidro); P.caixa(w + 0.4, 0.18, 0.2, x, y + h / 2 + 0.12, z, mold); } } }
  function mansarda(P, T, x, y, z, w, d, h, inc, mat) { const g = new T.CylinderGeometry(Math.SQRT1_2 * (1 - inc), Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4); P.add(g, mat, x, y + h / 2, z, { sx: w, sy: h, sz: d }); }
  function cupula(P, x, y, z, r, h, mat, ouro) { P.cil(r + 0.4, r + 0.6, 2.2, x, y + 1.1, z, ouro ? mat : mat, { seg: 32 }); P.esfera(r, x, y + 2.2, z, mat, { seg: 32, segV: 12, thetaL: Math.PI / 2, sy: h / r }); if (ouro) { P.toro(r * 0.98, 0.25, x, y + 2.3, z, ouro, { rx: Math.PI / 2, seg: 40 }); P.cil(1.2, 1.4, 2.4, x, y + 2.2 + h + 1.0, z, ouro, { seg: 16 }); P.esfera(1.0, x, y + 2.2 + h + 2.8, z, ouro, { seg: 14, segV: 10 }); } }
  /** Contorno em U (ferradura) — semicírculo de raio r atrás (para +z) e lados retos de comprimento Ls até a boca (−z). */
  function contornoU(L, r, n) { n = n || 28; const pts = [[r, L.zac - L.Ls]]; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pts.push([r * Math.cos(a), L.zac + r * Math.sin(a)]); } pts.push([-r, L.zac - L.Ls]); return pts; }
  function bandaU(T, L, r0, r1) { const a = contornoU(L, r0), b = contornoU(L, r1).reverse(), s = new T.Shape(); a.concat(b).forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; }
  function formaPts(T, pts) { const s = new T.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; }
  function meiaLargU(L, z) { return z <= L.zac ? L.R : Math.sqrt(Math.max(0, L.R * L.R - (z - L.zac) * (z - L.zac))); }

  /* ═════════════════════════════ EXTERIOR (sempre) ═════════════════════════════ */
  function matsEst(K, est) {
    const pedra = K.pintado(est === 'colon' ? 0xebe3d1 : est === 'municipal' ? 0xe9dfc8 : 0xe6d9bc), pedra2 = K.pintado(est === 'colon' ? 0xd9cfba : est === 'municipal' ? 0xd6c7a6 : 0xd5c39c);
    return { pedra, pedra2, ouro: K.metal(0xd4af37, 0.28), verde: K.pintado(0x5f9e8f), ardosia: K.pintado(0x4b5563), vidro: K.vidro(0x1e293b, 0.75), escuro: K.pintado(0x1c1917), bronze: K.metal(0x8c6a3f, 0.4), marmVerde: K.brilho(0x2f5d4f), marmRosa: K.brilho(0xa5626a), branco: K.pintado(0xf5f0e6) };
  }
  function exteriorItaliano(P, c, L) {
    const K = c.K, T = P.T, M = matsEst(K, L.estilo), W = L.W, D = L.D, Hf = L.Hf, e = 0.7;
    /* embasamento e escadaria frontal */
    P.caixa(W, L.yP, D, 0, L.yP / 2, 0, M.pedra2);
    for (let i = 0; i < 6; i++) P.caixa(W * 0.72 - i * 0.2, 0.2, 0.42, 0, 0.1 + i * 0.2, D / 2 + 2.6 - i * 0.42, M.pedra2);
    /* blocos: frente, sala, caixa cênica, fundos (paredes + cobertura + cornija) */
    const bloco = (z0, z1, w, h, frente) => { const zc = (z0 + z1) / 2, d = z1 - z0; const hp = h - L.yP - 0.3;   /* [378ª] as paredes entram 20 cm na cobertura (iam até o topo dela: faces no mesmo plano) */
      [-1, 1].forEach((s) => P.caixa(e, hp, d, s * (w / 2 - e / 2), L.yP + hp / 2, zc, M.pedra)); if (!frente) P.caixa(w, hp, e, 0, L.yP + hp / 2, z0 + e / 2, M.pedra); P.caixa(w + 0.6, 0.5, d + 0.6, 0, h - 0.25, zc, M.pedra2); P.caixa(w, 0.4, d, 0, h - 0.7, zc, M.escuro); };
    bloco(L.zF0, D / 2, W, Hf, true); bloco(L.zp, L.zF0, W, Hf - 2, true); bloco(L.zsb, L.zp, L.Wt, L.torreH, true); bloco(-D / 2, L.zsb, L.Wb, Hf * 0.72, false);
    [[L.zF0, Hf, 2.2], [L.zp, Hf - 2, 1.2]].forEach(([z, y, h]) => P.caixa(W, h, 0.8, 0, y - h / 2 - 0.02, z, M.pedra2));
    /* [378ª] "faces invisíveis": a caixa cênica não tinha parede na frente nem atrás acima dos telhados vizinhos, e a sala ficava aberta dos dois lados dela (via-se através do prédio) */
    { const tT = L.torreH - 0.3, ya = Hf - 2.4, yb = Hf * 0.72 - 0.4, hs = Hf - 2.3 - L.yP, ls = (W - L.Wt) / 2 - e; P.caixa(L.Wt - 2 * e, tT - ya, e, 0, (tT + ya) / 2, L.zp - e / 2, M.pedra); P.caixa(L.Wt - 2 * e, tT - yb, e, 0, (tT + yb) / 2, L.zsb + e / 2, M.pedra); if (ls > 0.1) [-1, 1].forEach((s) => P.caixa(ls, hs, e, s * (L.Wt + ls) / 2, L.yP + hs / 2, L.zp + e / 2, M.pedra)); }
    /* janelas laterais (2 fileiras) */
    [-1, 1].forEach((s) => { janelas(P, L.zF0 + 2, D / 2 - 4, 7, s * (W / 2 + 0.02), 7, 2.2, 4.2, M.vidro, M.pedra2, true); janelas(P, L.zF0 + 2, D / 2 - 4, 16, s * (W / 2 + 0.02), 7, 2.0, 3.6, M.vidro, M.pedra2, true); janelas(P, -D / 2 + 3, L.zsb - 2, 6, s * (L.Wb / 2 + 0.02), 4, 1.6, 2.6, M.vidro, M.pedra2, true); janelas(P, L.zsb + 3, L.zp - 3, L.torreH * 0.55, s * (L.Wt / 2 + 0.02), 3, 1.6, 4, M.vidro, M.pedra2, true); });
    /* cobertura técnica (climatização) sobre os fundos */
    /* [378ª] "partes voando": só cabem na cobertura dos fundos as máquinas que ela comporta (no teatro municipal duas delas ficavam no ar, dentro da caixa cênica) */
    { const df = L.zsb + D / 2, nAC = Math.max(1, Math.min(3, Math.floor((df - 5.5) / 5) + 1)); for (let i = 0; i < nAC; i++) { const z = -D / 2 + (nAC > 1 ? 4 + i * 5 : Math.min(4, df / 2)), z0 = z - 1, z1 = Math.min(z + 7, L.zsb + 0.3); P.caixa(4, 2.2, Math.min(3, df - 0.4), -L.Wb / 4, Hf * 0.72 + 1.1, z, K.pintado(0x9ca3af)); P.cil(0.9, 0.9, 0.3, -L.Wb / 4, Hf * 0.72 + 2.3, z, K.pintado(0x374151), { seg: 16 }); P.caixa(0.8, 0.8, z1 - z0, -L.Wb / 4 + 2.38, Hf * 0.72 + 0.4, (z0 + z1) / 2, K.metal(0xb6bcc4)); } }
    /* fachada por estilo */
    if (L.estilo === 'garnier') fachadaGarnier(P, T, K, M, L); else if (L.estilo === 'colon') fachadaColon(P, T, K, M, L); else fachadaMunicipal(P, T, K, M, L);
  }
  function fachadaGarnier(P, T, K, M, L) {
    const W = L.W, D = L.D, Hf = L.Hf, zf = D / 2, wc = W * 0.7, n = 7, pas = wc / n, arcos = []; for (let i = 0; i < n; i++) arcos.push({ x: -wc / 2 + pas * (i + 0.5), w: pas * 0.62, h: 7.4 });
    paredeArcos(P, T, -wc / 2, wc / 2, L.yP, 10.2, zf - 0.4, 0.8, arcos, M.pedra);                                 /* arcada do térreo */
    P.caixa(wc + 1, 0.6, 1.4, 0, 10.4, zf - 0.2, M.pedra2);
    P.caixa(wc, 12, 0.6, 0, 16.6, zf - 3, M.pedra);                                                                   /* parede recuada da loggia */
    for (let i = 0; i < n; i++) { const x = -wc / 2 + pas * (i + 0.5); P.caixa(pas * 0.42, 6.5, 0.15, x, 15.5, zf - 2.68, M.vidro); P.caixa(pas * 0.5, 0.35, 0.4, x, 18.95, zf - 2.6, M.ouro); P.cil(0.9, 0.9, 0.2, x, 20.6, zf - 2.6, M.pedra2, { rx: Math.PI / 2, seg: 18 }); P.esfera(0.55, x, 20.6, zf - 2.4, M.ouro, { seg: 12, segV: 8 }); }
    for (let i = 0; i <= n; i++) { const x = -wc / 2 + pas * i; [-0.75, 0.75].forEach((dx) => coluna(P, x + dx, 10.7, zf - 0.9, 10.6, 0.5, M.pedra2, M.ouro)); }
    P.caixa(wc + 1.2, 1.6, 2.4, 0, 22.3, zf - 1.2, M.pedra2); P.caixa(wc + 1.6, 0.5, 2.8, 0, 23.3, zf - 1.2, M.pedra);    /* entablamento e cornija */
    P.caixa(wc, 5.2, 1.0, 0, 26.2, zf - 1.5, M.pedra); P.caixa(wc - 2, 1.0, 0.2, 0, 26.6, zf - 0.98, M.ouro);         /* ático com friso dourado */
    for (let i = 0; i < 9; i++) P.esfera(0.45, -wc / 2 + 1 + i * (wc - 2) / 8, 25, zf - 0.95, M.ouro, { seg: 10, segV: 6 });
    /* pavilhões das pontas: avançados, nicho com grupo escultórico e grupo dourado no topo */
    [-1, 1].forEach((s) => { const xc = s * (wc / 2 + (W - wc) / 4), w = (W - wc) / 2; P.caixa(w, Hf - L.yP, 2, xc, L.yP + (Hf - L.yP) / 2, zf + 0.3, M.pedra); P.caixa(w * 0.6, 7, 0.4, xc, L.yP + 4.5, zf + 1.35, M.escuro); estatua(P, xc, L.yP + 0.3, zf + 1.6, 4.5, M.branco); P.caixa(w + 0.6, 0.6, 2.6, xc, Hf + 0.3, zf + 0.3, M.pedra2); estatua(P, xc - 1, Hf + 0.6, zf + 0.3, 5, M.ouro); estatua(P, xc + 1, Hf + 0.6, zf + 0.3, 4.4, M.ouro, true); P.cil(1.3, 1.3, 0.25, xc, 16, zf + 1.35, M.marmVerde, { rx: Math.PI / 2, seg: 20 }); });
    /* cúpula de cobre sobre a sala + frontão da caixa cênica com estátua dourada com lira */
    cupula(P, 0, Hf - 2, L.zac, L.domo.r, L.domo.h, M.verde, M.ouro);
    const tri = new T.Shape(); tri.moveTo(-L.Wt / 2, 0); tri.lineTo(L.Wt / 2, 0); tri.lineTo(0, 9); tri.closePath(); P.extrudar(tri, 1.2, 0, L.torreH, L.zp + 0.2, M.pedra2);
    P.caixa(L.Wt + 1, 0.6, (L.zp - L.zsb) + 1, 0, L.torreH, (L.zp + L.zsb) / 2, M.verde); estatua(P, 0, L.torreH + 9, L.zp + 0.2, 5.5, M.ouro, true); [-1, 1].forEach((s) => estatua(P, s * L.Wt / 2, L.torreH, L.zp + 0.2, 3.6, M.ouro));
    /* rotundas laterais (pavilhões de acesso) */
    [-1, 1].forEach((s) => { const x = s * (W / 2 - 4.2); P.cil(4.2, 4.2, 17, x, L.yP + 8.5, L.zac, M.pedra, { seg: 28 }); for (let k = 0; k < 10; k++) { const a = Math.PI * k / 9; coluna(P, x + s * Math.sin(a) * 4.7, L.yP + 9, L.zac + Math.cos(a) * 4.7, 7.5, 0.3, M.pedra2, M.ouro); } cupula(P, x, L.yP + 17, L.zac, 4.2, 3, M.verde, M.ouro); });
  }
  function fachadaColon(P, T, K, M, L) {
    const W = L.W, D = L.D, Hf = L.Hf, zf = D / 2, arcos = []; for (let i = 0; i < 5; i++) arcos.push({ x: -W * 0.3 + i * W * 0.15, w: 3.2, h: 6.2 });
    paredeArcos(P, T, -W / 2, W / 2, L.yP, 9, zf - 0.35, 0.7, arcos, M.pedra);
    for (let k = 0; k < 6; k++) P.caixa(W, 0.08, 0.1, 0, L.yP + 0.8 + k * 1.3, zf + 0.02, M.pedra2);                   /* almofadado (rusticado) */
    P.caixa(W, Hf - 9, 0.7, 0, 9 + (Hf - 9) / 2, zf - 0.35, M.pedra);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = -W / 2 + W * (i + 0.5) / 9, y = 12.5 + r * 6.2; P.caixa(2.0, 3.6, 0.15, x, y, zf + 0.02, M.vidro); const tr = new T.Shape(); tr.moveTo(-1.3, 0); tr.lineTo(1.3, 0); tr.lineTo(0, 0.8); tr.closePath(); P.extrudar(tr, 0.3, x, y + 2.0, zf + 0.15, M.pedra2); if (i < 8) P.caixa(0.5, 5.6, 0.25, x + W / 18, y, zf + 0.1, M.pedra2); }
    /* pórtico central com 6 colunas e balcão com balaustrada */
    for (let i = 0; i < 6; i++) coluna(P, -9 + i * 3.6, L.yP, zf + 3.2, 7.8, 0.45, M.pedra2, M.pedra2);
    P.caixa(20.5, 0.8, 4.4, 0, 9.4, zf + 1.9, M.pedra2); balaustrada(P, -10, 10, 9.8, zf + 3.9, M.pedra2);
    P.caixa(W + 1, 1.0, 1.6, 0, Hf - 0.5, zf - 0.1, M.pedra2); balaustrada(P, -W / 2, W / 2, Hf, zf + 0.3, M.pedra2);
    /* mansardas de ardósia com lucarnas; pavilhões de canto com cúpula mansarda */
    mansarda(P, T, 0, Hf, (L.zF0 + zf) / 2, W - 2, zf - L.zF0 - 2, 6, 0.35, M.ardosia);
    for (let i = 0; i < 7; i++) { const x = -W / 2 + 6 + i * (W - 12) / 6; P.caixa(1.4, 1.8, 1.4, x, Hf + 2.2, zf - 2.2, M.pedra2); P.caixa(1.0, 1.2, 0.1, x, Hf + 2.2, zf - 1.48, M.vidro); }
    [-1, 1].forEach((s) => { const x = s * (W / 2 - 4); mansarda(P, T, x, Hf, zf - 4, 8, 8, 8, 0.55, M.ardosia); P.esfera(1.4, x, Hf + 8, zf - 4, M.ardosia, { seg: 12, segV: 8, thetaL: Math.PI / 2 }); P.cil(0.15, 0.15, 2.5, x, Hf + 10.2, zf - 4, M.ouro, { seg: 6 }); });
    mansarda(P, T, 0, Hf - 2, (L.zp + L.zF0) / 2, W - 1, L.zF0 - L.zp - 1, 5, 0.3, M.ardosia);
    mansarda(P, T, 0, L.torreH, (L.zp + L.zsb) / 2, L.Wt, L.zp - L.zsb, 3, 0.25, M.ardosia);
  }
  function fachadaMunicipal(P, T, K, M, L) {
    const W = L.W, D = L.D, Hf = L.Hf, zf = D / 2, arcos = []; for (let i = 0; i < 3; i++) arcos.push({ x: -5 + i * 5, w: 2.8, h: 5 });
    paredeArcos(P, T, -W / 2, W / 2, L.yP, Hf - 0.3, zf - 0.35, 0.7, arcos, M.pedra); arcos.forEach((a) => P.caixa(a.w - 0.02, 0.03, 0.9, a.x, L.yP + 0.015, zf - 0.35, M.pedra2, { semArred: true }));   /* soleiras */
    for (let i = 0; i < 4; i++) coluna(P, -6 + i * 4, L.yP, zf + 3.5, 11, 0.55, M.pedra2, M.pedra2);
    P.caixa(15, 1.2, 4.5, 0, L.yP + 11.6, zf + 1.9, M.pedra2); const tri = new T.Shape(); tri.moveTo(-8, 0); tri.lineTo(8, 0); tri.lineTo(0, 3.6); tri.closePath(); P.extrudar(tri, 0.8, 0, L.yP + 12.2, zf + 3.5, M.pedra2);
    estatua(P, 0, L.yP + 15.8, zf + 3.5, 3, M.ouro, true); [-1, 1].forEach((s) => janelas(P, s * 9, s * (W / 2 - 1), 12, zf + 0.05, 2, 1.8, 3.6, M.vidro, M.pedra2));
    P.caixa(W + 1, 0.8, 1.4, 0, Hf - 0.4, zf - 0.1, M.pedra2); balaustrada(P, -W / 2, W / 2, Hf, zf + 0.2, M.pedra2);
    cupula(P, 0, Hf, (L.zF0 + zf) / 2 - 2, L.domo.r, L.domo.h, M.verde, M.ouro);
  }
  function exteriorElisabetano(P, c, L) {
    const K = c.K, T = P.T, n = 20, R0 = 15.2, R1 = 11.6, cal = K.pintado(0xf3ead7), viga = K.madeira(0x4a3121), palha = K.pintado(0xb08d57), pal = K.madeira(0x8a5a33);
    for (let i = 0; i < n; i++) {
      const a0 = TAU * i / n, a1 = TAU * (i + 1) / n, am = (a0 + a1) / 2, lado = 2 * R0 * Math.sin(Math.PI / n), ladoI = 2 * R1 * Math.sin(Math.PI / n), entrada = i === 0;
      const xo = Math.sin(am) * R0 * Math.cos(Math.PI / n), zo = Math.cos(am) * R0 * Math.cos(Math.PI / n);
      if (!entrada) { P.caixa(lado, 9, 0.3, xo, 4.5, zo, cal, { ry: am }); for (let k = 0; k < 3; k++) P.caixa(lado, 0.18, 0.34, xo, 0.2 + k * 3, zo, viga, { ry: am }); P.caixa(0.22, 9, 0.34, Math.sin(a0) * R0, 4.5, Math.cos(a0) * R0, viga, { ry: am }); P.caixa(lado * 0.9, 0.12, 0.34, xo, 1.6, zo, viga, { ry: am, rz: 0.5 }); }
      else { P.caixa(lado, 3, 0.3, xo, 7.5, zo, cal, { ry: am }); }
      const xi = Math.sin(am) * R1 * Math.cos(Math.PI / n), zi = Math.cos(am) * R1 * Math.cos(Math.PI / n);
      P.cil(0.13, 0.13, 9, Math.sin(a0) * R1, 4.5, Math.cos(a0) * R1, viga, { seg: 6 });
      [3.2, 6.2].forEach((y) => { const xm = (xo + xi) / 2, zm = (zo + zi) / 2; P.caixa((lado + ladoI) / 2, 0.2, R0 - R1, xm, y, zm, pal, { ry: am }); P.caixa(ladoI, 0.9, 0.08, xi, y + 0.55, zi, viga, { ry: am }); if (!entrada) { const rd = 13.72 * Math.cos(Math.PI / n); P.caixa(2 * 13.1 * Math.sin(Math.PI / n), 0.3, 1.3, Math.sin(am) * rd, y + 0.25, Math.cos(am) * rd, pal, { ry: am }); } });   /* [378ª] degrau da segunda fila (as cadeiras dela ficavam 30 cm no ar) */
    }
    P.torno([[R1 - 0.55, 8.95], [R0 + 0.75, 8.95], [R0 + 0.75, 9.2], [(R0 + R1) / 2, 11.9], [R1 - 0.55, 9.2], [R1 - 0.55, 8.95]], 0, 0, 0, palha, { seg: n });   /* [378ª] telhado de sapê de duas águas, num anel só: as placas subiam para fora (como um funil) e deixavam frestas */
    /* palco de impulso, colunas e "céu", casa dos atores */
    P.caixa(11.5, 1.5, 8.5, 0, 0.75, -6.5, pal); P.caixa(11.7, 0.08, 8.7, 0, 1.52, -6.5, K.madeira(0x9a6a3c));
    [-1, 1].forEach((s) => coluna(P, s * 4.2, 1.5, -4.2, 7, 0.32, K.brilho(0x7f5a3a), K.metal(0xd4af37, 0.3)));
    P.caixa(12, 0.4, 7.5, 0, 8.7, -7.4, K.pintado(0x1e3a8a)); for (let k = 0; k < 12; k++) P.esfera(0.12, -5 + k * 0.9, 8.42, -6.2 + (k % 3), K.emissor(0xfde68a, 1.5), { seg: 6, segV: 4 });   /* estrelas do "céu" do palco, encostadas nele ([378ª]) */
    P.caixa(14, 9, 1.2, 0, 4.5, -11.2, cal); [-3.5, 3.5].forEach((x) => P.caixa(1.8, 3, 0.3, x, 3, -10.55, K.madeira(0x3b2414))); P.caixa(1.6, 3.2, 0.1, 0, 3.1, -10.58, K.tecido(0x7f1d1d)); P.caixa(14, 0.25, 2.2, 0, 5.4, -9.6, pal); balaustrada(P, -6, 6, 5.5, -8.6, viga);
  }
  function exteriorArena(P, c, L) {
    const K = c.K, W = L.W, D = L.D, H = L.H, par = K.pintado(0x334155), vid = K.vidro(0x93c5fd, 0.35), con = K.pintado(0x9ca3af), preto = K.pintado(0x111827);
    P.caixa(W, H, 0.4, 0, H / 2, -D / 2 + 0.2, par); [-1, 1].forEach((s) => P.caixa(0.4, H, D, s * (W / 2 - 0.2), H / 2, 0, par)); P.caixa(W, H - 4.5, 0.4, 0, 4.5 + (H - 4.5) / 2, D / 2 - 4.2, par);
    P.caixa(W, 4.5, 0.12, 0, 2.25, D / 2 - 0.1, vid); for (let i = 0; i <= 10; i++) P.caixa(0.12, 4.5, 0.2, -W / 2 + i * W / 10, 2.25, D / 2 - 0.1, K.metal(0x64748b)); P.caixa(W, 0.4, 4.4, 0, 4.7, D / 2 - 2.1, con); P.caixa(W, 0.5, D, 0, H, 0, con);
    P.caixa(9, 0.6, 9, 0, 0.3, -2, preto);                                                                           /* palco central */
    const bancos = [[0, -2 + 6.5, 0], [0, -2 - 6.5, Math.PI], [6.5, -2, Math.PI / 2], [-6.5, -2, -Math.PI / 2]];
    bancos.forEach(([x, z, ry]) => { for (let r = 0; r < 8; r++) { const d = 0.6 + r * 0.95; P.caixa(16 + r * 1.9, 0.45 * (r + 1), 0.95, x + Math.sin(ry) * (d - 0.6), 0.225 * (r + 1), z + Math.cos(ry) * (d - 0.6), K.pintado(0x1f2937), { ry }); } });
    for (let i = -2; i <= 2; i++) { P.caixa(26, 0.25, 0.25, 0, H - 2, -2 + i * 4, K.metal(0x9ca3af)); P.caixa(0.25, 0.25, 26, i * 4, H - 2, -2, K.metal(0x9ca3af)); if (i % 2 === 0) [-10, -2, 6].forEach((z) => P.cil(0.04, 0.04, 1.95, i * 4, H - 1.0, z, K.metal(0x9ca3af), { seg: 6 })); }   /* [378ª] tirantes: a grelha de luz pende da cobertura */
    P.caixa(6, 2.4, 0.6, -W / 2 + 6, 1.2, D / 2 - 5, K.madeira(0x7c4a24)); /* bilheteria */
  }
  function exteriorBlackBox(P, c, L) {
    const K = c.K, W = L.W, D = L.D, H = L.H, preto = K.pintado(0x0b0b0c), ext = K.pintado(0x52525b);
    P.caixa(W, H, 0.4, 0, H / 2, -D / 2 + 0.2, ext); [-1, 1].forEach((s) => P.caixa(0.4, H, D, s * (W / 2 - 0.2), H / 2, 0, ext)); P.caixa(W, H, 0.4, 0, H / 2, D / 2 - 0.2, ext); P.caixa(W, 0.4, D, 0, H, 0, ext);
    P.caixa(W - 0.9, H - 0.4, 0.05, 0, H / 2, -D / 2 + 0.45, preto); [-1, 1].forEach((s) => P.caixa(0.05, H - 0.4, D - 1, s * (W / 2 - 0.45), H / 2, 0, preto)); P.caixa(W - 0.9, 0.02, D - 0.9, 0, 0.01, 0, preto);
    P.caixa(3, 2.6, 0.5, 0, 1.3, D / 2 - 0.15, K.pintado(0x111827)); P.caixa(2.4, 2.4, 0.1, 0, 1.2, D / 2 + 0.1, K.vidro(0x0f172a, 0.6));
    for (let r = 0; r < 6; r++) P.caixa(14, 0.42 * (r + 1), 0.9, 0, 0.21 * (r + 1), 3 + r * 0.9, K.pintado(0x18181b));    /* arquibancada retrátil */
    for (let i = 0; i < 6; i++) P.caixa(W - 0.85, 0.12, 0.12, 0, H - 1.2, -D / 2 + 2 + i * 4.5, K.metal(0x6b7280));   /* varas de luz, de parede a parede ([378ª]) */
    P.caixa(12, 0.3, 6, 0, 0.15, -6, preto);
  }
  function exteriorAnfiteatro(P, c, L) {
    const K = c.K, T = P.T, ped = K.pintado(0xd6cbb2), ped2 = K.pintado(0xc4b79a), R0 = 9.5, R1 = 30, n = 22;
    for (let k = 0; k < n; k++) { const r0 = R0 + (R1 - R0) * k / n, r1 = R0 + (R1 - R0) * (k + 1) / n, h = 0.42 * (k + 1); const g = new T.RingGeometry(r0, r1, 48, 1, Math.PI - 0.15, Math.PI + 0.3); g.rotateX(-Math.PI / 2); P.add(g, k % 2 ? ped : ped2, 0, h, 0); const w = new T.CylinderGeometry(r0, r0, 0.42, 48, 1, true, -Math.PI / 2 - 0.15, Math.PI + 0.3), ix = w.index.array, nr = w.attributes.normal.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < nr.length; i++) nr[i] = -nr[i]; P.add(w, ped2, 0, h - 0.21, 0); }   /* [378ª] o espelho do degrau olha para a orquestra (estava virado para trás: via-se através da arquibancada) */
    /* [378ª] a arquibancada ficava no ar, com cinco lajes soltas no chão: agora tem o muro de trás, os muros das pontas (analemas), as paredes radiais que
       sustentam os degraus por baixo e as escadas entre os setores */
    const hT = 0.42 * n, pr = new T.Shape(); pr.moveTo(R0, 0); pr.lineTo(R0, 0.42); for (let k = 0; k < n; k++) { const r1 = R0 + (R1 - R0) * (k + 1) / n; pr.lineTo(r1 - 0.02, 0.42 * (k + 1) - 0.03); if (k < n - 1) pr.lineTo(r1 - 0.02, 0.42 * (k + 1) - 0.03); } pr.lineTo(R1, 0); pr.closePath();
    [-1, 1].forEach((s) => P.extrudar(pr, 0.5, 0, 0, 0, ped, { ry: s > 0 ? 0.15 + 0.012 : Math.PI - 0.15 - 0.012 })); for (let i = 1; i < 8; i++) P.extrudar(pr, 0.35, 0, -0.02, 0, ped2, { ry: 0.15 - i * (Math.PI + 0.3) / 8 });
    P.add(new T.CylinderGeometry(R1 + 0.02, R1 + 0.02, hT, 48, 1, true, -Math.PI / 2 - 0.15, Math.PI + 0.3), ped, 0, hT / 2, 0); P.toro(R1 + 0.05, 0.18, 0, hT, 0, ped2, { rx: Math.PI / 2, arco: Math.PI + 0.3, rz: -0.15, seg: 48, segT: 6 });
    for (let j = 1; j < 4; j++) { const a = -Math.PI / 2 - 0.15 + j * (Math.PI + 0.3) / 4; for (let k = 0; k < n; k += 2) { const r = R0 + (R1 - R0) * (k + 0.75) / n; P.caixa(1.1, 0.21, (R1 - R0) / n * 0.9, Math.sin(a) * r, 0.42 * (k + 1) + 0.105, Math.cos(a) * r, ped, { ry: a, semArred: true }); } }
    P.cil(R0 - 0.3, R0 - 0.3, 0.1, 0, 0.05, 0, K.pintado(0xcfc3a3), { seg: 40 });
    P.caixa(20, 1.4, 5, 0, 0.7, -13, ped); P.caixa(26, 8, 2.5, 0, 4, -16.8, ped2); for (let i = 0; i < 8; i++) coluna(P, -11.4 + i * 3.26, 1.4, -15.3, 6, 0.32, ped, ped2); [-6, 0, 6].forEach((x) => P.caixa(2.0, 3.4, 0.2, x, 1.4 + 1.7, -15.5, K.pintado(0x3f3a33))); P.caixa(26, 0.6, 3.2, 0, 8.2, -16.2, ped);
  }

  /* ═════════════════════════════ cartazes (CanvasTexture) ═════════════════════════════ */
  /* [235ª] GANCHOS para peças com encenação própria (ex.: A Paixão de Cristo — js/objetos/od-paixao-cristo.js): cada gancho pode ter
   * cenario(cv, tipo) → true se desenhou · cartaz(cv, ev, nome) → true se desenhou · robos(R, S) · ato(R, S) · fala(R, S, i) · quadro(R, dt) · fim(R) */
  const GANCHOS = [];
  const gancho = (nome, ...args) => { let r = false; GANCHOS.forEach((g) => { if (typeof g[nome] === 'function') { try { if (g[nome](...args)) r = true; } catch (e) { console.warn('[teatro] gancho ' + nome, e); } } }); return r; };
  function desenharCartaz(cv, ev, nome) {
    if (gancho('cartaz', cv, ev, nome)) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, conc = ev.tipo === 'concerto', gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, conc ? '#1e1b4b' : '#450a0a'); gr.addColorStop(1, conc ? '#0f172a' : '#1c0505'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d4af37'; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 2; g.strokeRect(22, 22, W - 44, H - 44);
    g.fillStyle = '#fde68a'; g.textAlign = 'center'; g.font = 'italic 22px Georgia, serif'; g.fillText(nome || 'Temporada', W / 2, 62);
    g.save(); g.translate(W / 2, H * 0.36); g.fillStyle = '#d4af37';
    if (conc) { g.beginPath(); g.ellipse(0, 30, 34, 46, 0, 0, TAU); g.ellipse(0, -30, 26, 34, 0, 0, TAU); g.fill(); g.fillRect(-4, -140, 8, 100); g.fillStyle = '#1e1b4b'; g.fillRect(-12, 10, 24, 6); }
    else { const masc = (dx, triste) => { g.beginPath(); g.ellipse(dx, 0, 46, 58, 0, 0, TAU); g.fill(); g.fillStyle = '#450a0a'; g.beginPath(); g.ellipse(dx - 17, -12, 9, 6, 0, 0, TAU); g.ellipse(dx + 17, -12, 9, 6, 0, 0, TAU); g.fill(); g.lineWidth = 5; g.strokeStyle = '#450a0a'; g.beginPath(); if (triste) g.arc(dx, 34, 16, Math.PI * 1.15, Math.PI * 1.85); else g.arc(dx, 14, 18, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); g.fillStyle = '#d4af37'; }; masc(-34, false); masc(40, true); }
    g.restore(); g.fillStyle = '#fff'; g.font = 'bold 40px Georgia, serif'; const tit = ev.titulo; let y = H * 0.66; const pal = tit.split(' '), lin = []; let l = ''; pal.forEach((p) => { if (g.measureText(l + p).width > W - 60) { lin.push(l); l = ''; } l += p + ' '; }); lin.push(l); lin.forEach((t) => { g.fillText(t.trim(), W / 2, y); y += 44; });
    g.font = '20px Georgia, serif'; g.fillStyle = '#fde68a'; g.fillText(conc ? (ev.obras || []).map((k) => OBRAS[k].compositor.split(' (')[0].split(' ').pop()).join(' · ') : (ev.autor || ''), W / 2, y + 6);
    g.font = 'bold 26px system-ui, sans-serif'; g.fillStyle = '#fff'; g.fillText((ev.quando || '') .toUpperCase(), W / 2, H - 70); g.font = '16px system-ui'; g.fillStyle = '#fca5a5'; g.fillText('Ingressos na bilheteria · ' + (conc ? 'Orquestra robô' : 'Elenco robô'), W / 2, H - 40);
  }
  function cartazes(g0, c, L, R) {
    const T = c.T, cv = document.createElement('canvas'); cv.width = 384; cv.height = 576; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; const mat = new T.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: 0x222222, emissiveMap: tx, emissiveIntensity: 0.35 });
    R.cartaz = { cv, tx, mat, sig: '' }; const pos = [];
    if (L.fam === 'italiano') { const zf = L.D / 2 + (L.estilo === 'colon' ? 0.1 : 0.05), wc = L.estilo === 'garnier' ? L.W * 0.7 : L.W * 0.6; [-1, 1].forEach((s) => pos.push([s * wc * 0.44, L.yP + 2.4, zf, 0])); [-1, 1].forEach((s) => pos.push([s * (L.W / 2 + 0.05), L.yP + 2.4, L.D / 2 - 6, s * Math.PI / 2])); }
    else if (L.fam === 'elisabetano') pos.push([-2.6, 1.8, 15.4, 0], [2.6, 1.8, 15.4, 0]); else if (L.fam === 'anfiteatro') pos.push([-9.77, 3.1, -15.5, 0], [9.77, 3.1, -15.5, 0]);   /* na parede da skené, entre as colunas */ else pos.push([-L.W / 2 + 3, 2.2, L.D / 2 + 0.05, 0], [L.W / 2 - 3, 2.2, L.D / 2 + 0.05, 0]);
    pos.forEach(([x, y, z, ry]) => { const m = new T.Mesh(new (T.PlaneGeometry)(1.6, 2.4), mat); m.position.set(x, y, z); m.rotation.y = ry; m.name = 'cartazTeatro'; g0.add(m); const f = new T.Mesh(new (T.BoxGeometry)(1.8, 2.6, 0.06), c.K.metal(0xd4af37, 0.3)); f.position.set(x - Math.sin(ry) * 0.04, y, z - Math.cos(ry) * 0.04); f.rotation.y = ry; g0.add(f);
      /* [378ª] os cartazes que ficam à frente da fachada ganharam pés (pairavam na frente do prédio) */
      const chao = L.fam === 'elisabetano' ? 0 : (L.estilo === 'garnier' && !ry ? L.yP : null); if (chao !== null) [-0.8, 0.8].forEach((dx) => { const h = y - 1.2 - chao, p = new T.Mesh(new (T.BoxGeometry)(0.07, h, 0.05), f.material); p.position.set(x + dx, chao + h / 2, z - 0.04); const b = new T.Mesh(new (T.BoxGeometry)(0.09, 0.05, 0.6), f.material); b.position.set(x + dx, chao + 0.025, z - 0.04); g0.add(p, b); }); });
    atualizarCartaz(R);
  }
  function atualizarCartaz(R) { if (!R.cartaz) return; const ev = proximo(), sig = ev.titulo + ev.quando; if (sig === R.cartaz.sig) return; R.cartaz.sig = sig; desenharCartaz(R.cartaz.cv, ev, R.obj.nome || TIPOS[R.tipo].rot.split(' (')[0]); R.cartaz.tx.needsUpdate = true; }

  /* ═════════════════════════════ INTERIOR (sob demanda) ═════════════════════════════ */
  function matsSala(T) {
    const S = (c, r, m, ex) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m || 0 }, ex || {}));
    const tex = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    const teto = tex(1024, 1024, (g, w, h) => { const cx = w / 2, cy = h / 2; const cores = ['#1e3a8a', '#b91c1c', '#047857', '#b45309', '#6d28d9', '#be185d', '#0e7490', '#a16207']; for (let i = 0; i < 16; i++) { g.fillStyle = cores[i % cores.length]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, w / 2, i * TAU / 16, (i + 1) * TAU / 16); g.fill(); } g.fillStyle = 'rgba(255,240,200,.25)'; for (let i = 0; i < 400; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 3, 0, TAU); g.fill(); } g.strokeStyle = '#d4af37'; g.lineWidth = 18; [0.2, 0.47].forEach((r) => { g.beginPath(); g.arc(cx, cy, w * r, 0, TAU); g.stroke(); }); g.fillStyle = '#fde68a'; g.beginPath(); g.arc(cx, cy, w * 0.12, 0, TAU); g.fill(); });
    const piso = tex(256, 256, (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e7dfd0' : '#7f2d2d'; g.fillRect(i * w / 4, j * w / 4, w / 4, w / 4); } }); piso.repeat.set(8, 8);
    const tapete = tex(128, 128, (g, w) => { g.fillStyle = '#7f1d1d'; g.fillRect(0, 0, w, w); g.strokeStyle = '#b45309'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2, w / 2, 10 + i * 14, 0, TAU); g.stroke(); } }); tapete.repeat.set(10, 10);
    const sala = { parede: S(0xf1e6cf, 0.7), estuque: S(0xfaf5ea, 0.8), ouro: S(0xd4af37, 0.3, 0.85), veludo: S(0x8b1a1a, 0.92), tapete: S(0xffffff, 0.95, 0, { map: tapete }), piso: S(0xffffff, 0.35, 0, { map: piso }), marmore: S(0xeee7dc, 0.25, 0.05), marmRosa: S(0xb76e79, 0.25, 0.05), marmVerde: S(0x3d6b5a, 0.25, 0.05), madeira: S(0x5a3a22, 0.6), teto: S(0xffffff, 0.75, 0, { map: teto }), assento: S(0x9b1c1c, 0.9), cristal: S(0xfff7e0, 0.05, 0.1, { emissive: 0xfff1c0, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 }), lampada: S(0xfffbeb, 0.3, 0, { emissive: 0xffe9a8, emissiveIntensity: 2.2 }) };
    const palco = { tabuado: S(0x9a6a3c, 0.55), preto: S(0x121212, 0.95), cortina: S(0xa3121e, 0.88), ribalta: S(0xfff3c4, 0.4, 0, { emissive: 0xffe2a0, emissiveIntensity: 1.5 }), metal: S(0x2b2b2b, 0.4, 0.8), cenario: S(0xffffff, 0.9, 0, { emissive: 0xffffff, emissiveIntensity: 0.12 }), vidro: new T.MeshStandardMaterial({ color: 0xbfe3f0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }), cromo: S(0xdfe3e8, 0.12, 0.95), louca: S(0xf8fafc, 0.2), azulejo: S(0xe0f2fe, 0.35), espelho: S(0xcfd8dc, 0.02, 1) };
    Object.values(sala).forEach((m) => { m.userData.base = { c: m.color.clone(), e: m.emissive ? m.emissive.clone() : null, ei: m.emissiveIntensity }; });
    return { sala, palco, todos: Object.values(sala).concat(Object.values(palco)) };
  }
  function construirInterior(R) {
    const L = R.L, eng = R.eng, T = eng.THREE, K = OD.kit(eng, false), Ms = matsSala(T), A = Ms.sala, B = Ms.palco, g = new T.Group(); g.name = 'teatroGrupo:interior';
    /* [234ª] o interior é montado em ZONAS (foyer, sala, palco, banheiros, fundos), cada uma num grupo — o InteriorCulling esconde as que passam da distância de renderização */
    let P = null, G = null; const zonas = {}, Z = (n) => { if (!zonas[n]) { const gz = new T.Group(); gz.name = 'teatroZona:zona:' + n; zonas[n] = { P: new OD.Pecas(T, K), g: gz }; } P = zonas[n].P; G = zonas[n].g; };
    const W = L.W, D = L.D, yP = L.yP, paredes = [], lajes = [], rampas = [], poligonos = [];
    const extr = (s, prof, y, mat) => P.extrudar(s, prof, 0, y, 0, mat, { rx: -Math.PI / 2 });
    const degraus = (x, z0, z1, ya, yb, w, sobe) => { const n = Math.max(2, Math.round((yb - ya) / 0.17)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, z = z0 + (z1 - z0) * t; P.caixa(w, (yb - ya) / n * (k + 1), Math.abs(z1 - z0) / n + 0.02, x, ya + (yb - ya) / n * (k + 1) / 2, z, A.marmore); } P.caixa(w * 0.45, 0.02, Math.abs(z1 - z0), x, (ya + yb) / 2 + 0.03, (z0 + z1) / 2, A.tapete, { rx: Math.atan2(yb - ya, Math.abs(z1 - z0)) * (z1 > z0 ? -1 : 1) }); rampas.push({ x, z: (z0 + z1) / 2, w, d: Math.abs(z1 - z0), y0: ya, y1: yb, eixo: 'z', sobe: (z1 > z0 ? 1 : -1) * sobe }); };
    /* pisos: vestíbulo + foyer (mármore xadrez), corredores laterais */
    Z('foyer'); P.caixa(W - 1.4, 0.06, L.zF - 0.7 - L.zab, 0, yP + 0.03, (L.zF - 0.7 + L.zab) / 2, A.piso);
    Z('sala'); [-1, 1].forEach((s) => P.caixa((W - 2 * (L.R + 3.6)) / 2 - 0.7, 0.06, L.zab - L.zp, s * ((L.R + 3.6) + (W / 2 - 0.7 - L.R - 3.6) / 2), yP + 0.03, (L.zab + L.zp) / 2, A.tapete));
    /* PLATEIA em declive (forma em U) */
    const sh = formaPts(T, contornoU(L, L.R)), sg = new T.ShapeGeometry(sh, 6), pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = -pa.getY(i); pa.setXYZ(i, x, L.rake(z) + 0.02, z); } sg.computeVertexNormals(); if (sg.index) { const ix = sg.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } } sg.computeVertexNormals();
    const mPl = new T.Mesh(sg, A.tapete); G.add(mPl); rampas.push({ x: 0, z: (L.zfu + L.zpf) / 2, w: 2 * L.R, d: L.zfu - L.zpf, y0: yP, y1: yP + 1.0, eixo: 'z', sobe: 1 });
    /* fosso da orquestra */
    const wF = L.pW + 4, zF0 = L.zpf, zF1 = L.zp + 1.0; P.caixa(wF, 0.1, zF0 - zF1, 0, 0.05, (zF0 + zF1) / 2, B.tabuado); P.caixa(wF, 1.3, 0.25, 0, yP + 0.25, zF0 + 0.12, A.madeira); P.caixa(wF + 0.1, 0.1, 0.35, 0, yP + 0.92, zF0 + 0.12, A.ouro);
    [-1, 1].forEach((s) => P.caixa(0.25, yP + 1.0, zF0 - zF1, s * wF / 2, (yP + 1.0) / 2, (zF0 + zF1) / 2, A.madeira)); lajes.push({ x: 0, z: (zF0 + zF1) / 2, w: wF, d: zF0 - zF1, y: 0.1 });
    /* CAMAROTES: ordens em U (laje, parapeito com corrimão dourado, divisórias, fundo) */
    const prof = 3.0; for (let i = 0; i < L.niveis; i++) {
      const y = L.yTier(i); extr(bandaU(T, L, L.R, L.R + prof + 0.4), 0.3, y - 0.15, A.parede); extr(bandaU(T, L, L.R - 0.02, L.R + 0.16), 1.0, y + 0.5, i % 2 ? A.estuque : A.parede); extr(bandaU(T, L, L.R - 0.08, L.R + 0.22), 0.1, y + 1.05, A.ouro); extr(bandaU(T, L, L.R - 0.05, L.R + 0.19), 0.18, y - 0.25, A.ouro);
      const nB = Math.round((Math.PI * L.R + 2 * L.Ls) / 2.4); for (let k = 1; k < nB; k++) { const p = pontoU(L, k / nB, L.R + prof / 2), q2 = pontoU(L, k / nB + 0.001, L.R + prof / 2), ang = Math.atan2(q2[0] - p[0], q2[1] - p[1]); const pc = pontoU(L, k / nB, L.R + (prof - 1.3) / 2), pi = pontoU(L, k / nB, L.R + 0.1), pe = pontoU(L, k / nB, L.R + prof - 1.3); P.caixa(0.1, 2.6, prof - 1.3, pc[0], y + 1.3, pc[1], A.estuque, { ry: ang + Math.PI / 2 }); paredes.push([pi[0], pi[1], pe[0], pe[1], y, y + 2.6, 0.1]); void p; }
      extr(bandaU(T, L, L.R + 1.38, L.R + 2.05), 0.25, y + 0.125, A.tapete);   /* [378ª] degrau da segunda fila */
      poligonos.push({ pts: contornoU(L, L.R - 0.05).concat(contornoU(L, L.R + prof + 0.85).reverse()), y });   /* [234ª] piso andável do camarote (com corredor de 1,3 m ao fundo) */
      for (let k = 0; k < 48; k++) { const a = pontoU(L, k / 48, L.R + 0.07), b = pontoU(L, (k + 1) / 48, L.R + 0.07); paredes.push([a[0], a[1], b[0], b[1], y, y + 1.05, 0.2]); }   /* parapeito */
    }
    /* paredes em U com portas (frisas da plateia e fundo dos camarotes) */
    const vaosU = (r) => { const tot = 2 * L.Ls + Math.PI * r, h = 1.25 / tot, t = (s) => s / tot; return [[t(L.Ls * 0.45) - h, t(L.Ls * 0.45) + h], [1 - t(L.Ls * 0.45) - h, 1 - t(L.Ls * 0.45) + h], [t(L.Ls + Math.acos(0.55) * r) - h, t(L.Ls + Math.acos(0.55) * r) + h], [t(L.Ls + Math.acos(-0.55) * r) - h, t(L.Ls + Math.acos(-0.55) * r) + h]]; };
    const paredeU = (r, y0, h, t, mat, vzIn) => { const N = 64, vz = vzIn || vaosU(r); for (let k = 0; k < N; k++) { const ta = k / N, tb = (k + 1) / N, tm = (ta + tb) / 2; if (vz.some(([a, b]) => tm > a && tm < b)) continue; const pa = pontoU(L, ta, r), pb = pontoU(L, tb, r), len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]); P.caixa(len + 0.03, h, t, (pa[0] + pb[0]) / 2, y0 + h / 2, (pa[1] + pb[1]) / 2, mat, { ry: Math.atan2(-(pb[1] - pa[1]), pb[0] - pa[0]) }); paredes.push([pa[0], pa[1], pb[0], pb[1], y0, y0 + h, t]); } };
    paredeU(L.R + 0.12, yP, L.yTier(0) - yP - 0.2, 0.25, A.madeira); paredeU(L.R + prof + 0.6, yP, L.yTier(0) - yP - 0.2, 0.4, A.parede);
    /* [234ª] ESCADAS DE ACESSO AOS CAMAROTES — em cada corredor lateral, lances alternados em dois trilhos (térreo → 1ª ordem → 2ª …); cada patamar
       encosta no fundo da ferradura e tem porta para o corredor dos camarotes daquela ordem. */
    const rU = L.R + prof + 0.6, z0E = L.zpf + 0.8, z1E = L.zac - 0.3, xa = L.R + 4.0 + 0.75, xb = xa + 1.5, wPat = xb + 0.7 - (rU - 0.25);
    const vaosEsc = (r, z) => { const tot = 2 * L.Ls + Math.PI * r, h = 0.85 / tot, t = (z - (L.zac - L.Ls)) / tot; return [[t - h, t + h], [1 - t - h, 1 - t + h]]; };
    [-1, 1].forEach((s) => {
      for (let i = 0; i < L.niveis; i++) {
        const ya = i ? L.yTier(i - 1) : yP, yb = L.yTier(i), par = i % 2 === 0, x = s * (par ? xa : xb), za = i === 0 ? L.zp + 0.6 : (par ? z0E + 0.75 : z1E - 0.75), zb = par ? z1E - 0.75 : z0E + 0.75, zPat = par ? z1E : z0E;
        degraus(x, za, zb, ya, yb, 1.4, 1); P.caixa(0.06, 0.06, Math.hypot(zb - za, yb - ya), x + s * 0.67, (ya + yb) / 2 + 0.95, (za + zb) / 2, A.ouro, { rx: Math.atan2(yb - ya, Math.abs(zb - za)) * (zb > za ? -1 : 1) }); [0.03, 0.35, 0.67, 0.97].forEach((t) => P.caixa(0.05, 1.0, 0.05, x + s * 0.67, ya + (yb - ya) * t + 0.45, za + (zb - za) * t, A.ouro, { semArred: true }));   /* [378ª] montantes do corrimão (era uma barra solta no ar) */
        P.caixa(wPat, 0.3, 1.5, s * (rU - 0.25 + wPat / 2), yb - 0.15, zPat, A.marmore); lajes.push({ x: s * (rU - 0.25 + wPat / 2), z: zPat, w: wPat, d: 1.5, y: yb, escada: i });
      }
    });
    for (let i = 0; i < L.niveis; i++) { const y0 = L.yTier(i) - 0.2, y1 = i + 1 < L.niveis ? L.yTier(i + 1) - 0.2 : yP + L.Ha; paredeU(rU, y0, y1 - y0, 0.4, A.parede, vaosEsc(rU, i % 2 === 0 ? z1E : z0E)); }
    /* teto pintado (original), molduras douradas e lustre */
    const tg = new T.ShapeGeometry(formaPts(T, contornoU(L, L.R + prof + 0.8)), 6); tg.rotateX(Math.PI / 2); const uv = tg.attributes.uv, tp = tg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (tp.getX(i) / (L.R + 4)) * 0.5 + 0.5, ((tp.getZ(i) - L.zac) / (L.R + 4)) * 0.5 + 0.5);
    const mT = new T.Mesh(tg, A.teto); mT.position.y = L.yTeto; G.add(mT); P.toro(L.R * 0.95, 0.25, 0, L.yTeto - 0.3, L.zac, A.ouro, { rx: Math.PI / 2, seg: 48 });
    /* BOCA DE CENA: parede do proscênio com vão, moldura dourada, colunas gigantes, lambrequim */
    const zp = L.zp, wA = 2 * (L.R + prof + 0.8), pW = L.pW, pH = L.pH, yPal = L.yPal;
    [-1, 1].forEach((s) => { const w = (wA - pW) / 2; P.caixa(w, L.Ha, 0.8, s * (pW / 2 + w / 2), yP + L.Ha / 2, zp, A.parede); paredes.push([s * pW / 2, zp, s * wA / 2, zp, 0, L.Ha + 2, 0.8]); coluna(P, s * (pW / 2 + 1.2), yP, zp + 0.9, L.Ha - 2.5, 0.75, A.marmRosa, A.ouro); for (let k = 0; k < L.niveis; k++) P.caixa(1.6, 2.4, 1.6, s * (pW / 2 + 3.2), L.yTier(k) + 1.2, zp + 1.0, A.estuque); });
    P.caixa(pW, L.Ha - pH - 1.1, 0.8, 0, yPal + pH + (L.Ha - pH - 1.1) / 2, zp, A.parede);
    P.caixa(pW + 1.2, 0.8, 0.5, 0, yPal + pH + 0.4, zp + 0.5, A.ouro); [-1, 1].forEach((s) => P.caixa(0.6, pH + 0.8, 0.5, s * (pW / 2 + 0.3), yPal + pH / 2, zp + 0.5, A.ouro));
    P.caixa(pW, 1.6, 0.25, 0, yPal + pH - 0.7, zp + 0.25, B.cortina); for (let k = 0; k < Math.round(pW / 0.35); k++) P.cil(0.04, 0.01, 0.35, -pW / 2 + 0.17 + k * 0.35, yPal + pH - 1.65, zp + 0.36, A.ouro, { seg: 5 });   /* lambrequim com franja */
    /* PALCO: estrado, coxias (pernas pretas), bambolinas, varas de luz, ciclorama com cenário, ribalta */
    Z('palco'); const zs0 = zp + 1.6, zs1 = L.zsb, wS = Math.min(L.Wt - 2, pW + 16); P.caixa(wS, yPal - yP, zs0 - zs1, 0, yP + (yPal - yP) / 2, (zs0 + zs1) / 2, A.madeira); P.caixa(wS, 0.05, zs0 - zs1, 0, yPal + 0.025, (zs0 + zs1) / 2, B.tabuado);
    lajes.push({ x: 0, z: (zs0 + zs1) / 2, w: wS, d: zs0 - zs1, y: yPal }); [-1, 1].forEach((s) => degraus(s * (wF / 2 + 0.9), L.zpf, zs0, yP, yPal, 1.4, 1));
    P.caixa(wS, 0.08, 0.15, 0, yPal + 0.08, zs0 - 0.08, B.ribalta);
    for (let k = 0; k < 4; k++) { const z = zp - 2 - k * (L.pD - 6) / 4; [-1, 1].forEach((s) => P.caixa(2.2, pH + 1, 0.12, s * (pW / 2 + 0.6), yPal + (pH + 1) / 2, z, B.preto)); P.caixa(pW + 3, 1.6, 0.12, 0, yPal + pH + 0.2, z, B.preto); P.caixa(pW + 2, 0.12, 0.12, 0, yPal + pH - 1.0, z + 0.4, B.metal); { const yU = L.torreH - 1.2, h1 = yU - (yPal + pH + 0.95), h2 = yU - (yPal + pH - 1.0); [-1, 0, 1].forEach((s) => { P.caixa(0.03, h1, 0.03, s * (pW / 2 + 0.6), yU - h1 / 2, z, B.metal, { semArred: true }); P.caixa(0.03, h2, 0.03, s * (pW / 2), yU - h2 / 2, z + 0.4, B.metal, { semArred: true }); }); P.caixa(wS - 0.2, 0.2, 0.46, 0, yU, z + 0.2, B.metal); }   /* [378ª] cabos das varas até o urdimento (bambolinas e luzes estavam soltas no ar) */ for (let j = 0; j < 6; j++) P.cil(0.13, 0.1, 0.35, -pW / 2 + 1 + j * (pW - 2) / 5, yPal + pH - 1.25, z + 0.4, B.metal, { rx: 0.6, seg: 8 }); }
    [-1, 1].forEach((s) => { paredes.push([s * wS / 2, zs0, s * wS / 2, zs1, yP, yPal + 12, 0.4]); P.caixa(0.4, L.torreH - yP - 1, zs0 - zs1, s * wS / 2, yP + (L.torreH - yP) / 2, (zs0 + zs1) / 2, A.estuque); });
    P.caixa(wS, L.torreH - yP - 1, 0.4, 0, yP + (L.torreH - yP) / 2, zs1, A.estuque);
    /* FOYER: grande escadaria (lance central + 2 laterais), patamar, galerias, colunas, candelabros, lustres */
    Z('foyer'); const zE0 = L.zFo + 1.5, larg = Math.min(9, W * 0.16), yPat = yP + 3.0, ySup = yP + 6.0, zPat = zE0 + 3, comp1 = 9;
    degraus(0, zPat + comp1, zPat, yP, yPat, larg, 1);
    P.caixa(larg * 2.6, yPat - yP, 3, 0, yP + (yPat - yP) / 2, zPat - 1.5, A.marmore); lajes.push({ x: 0, z: zPat - 1.5, w: larg * 2.6, d: 3, y: yPat });
    [-1, 1].forEach((s) => { const x = s * (larg * 0.8 + larg * 0.5); degraus(x, zPat, zPat + comp1, yPat, ySup, larg * 0.75, 1); P.caixa(larg * 0.8, 0.4, 2.6, s * 1.32 * larg, ySup - 0.2, zPat + comp1 + 1.3, A.marmore); lajes.push({ x: s * 1.32 * larg, z: zPat + comp1 + 1.3, w: larg * 0.8, d: 2.6, y: ySup }); balZ(P, x - s * larg * 0.4, zPat, zPat + comp1, yPat + 0.05, A.marmore); balZ(P, s * larg * 0.5, zPat + 0.5, zPat + comp1, yP + 0.05, A.marmore); P.torno([[0, 0], [0.5, 0], [0.4, 1.4], [0.15, 1.6], [0.12, 3.2], [0, 3.3]], s * (larg / 2 + 0.4), yP, zPat + comp1 + 0.8, A.ouro, { seg: 14 }); P.toro(0.5, 0.025, s * (larg / 2 + 0.4), yP + 3.24, zPat + comp1 + 0.8, A.ouro, { rx: Math.PI / 2, seg: 18, segT: 4 }); P.caixa(1.0, 0.03, 0.03, s * (larg / 2 + 0.4), yP + 3.24, zPat + comp1 + 0.8, A.ouro, { semArred: true }); P.caixa(0.03, 0.03, 1.0, s * (larg / 2 + 0.4), yP + 3.24, zPat + comp1 + 0.8, A.ouro, { semArred: true });   /* [378ª] braços do candelabro (os globos pairavam em volta dele) */ for (let j = 0; j < 5; j++) P.esfera(0.16, s * (larg / 2 + 0.4) + Math.cos(j * 1.25) * 0.5, yP + 3.4, zPat + comp1 + 0.8 + Math.sin(j * 1.25) * 0.5, A.lampada, { seg: 8, segV: 6 }); });
    [-1, 1].forEach((s) => { const x0 = s * (larg * 0.8 + larg * 0.5 + larg * 0.4), x1 = s * (W / 2 - 0.8); P.caixa(Math.abs(x1 - x0), 0.4, L.zV - 1 - zE0, (x0 + x1) / 2, ySup - 0.2, (zE0 + L.zV - 1) / 2, A.marmore); lajes.push({ x: (x0 + x1) / 2, z: (zE0 + L.zV - 1) / 2, w: Math.abs(x1 - x0), d: L.zV - 1 - zE0, y: ySup }); balZ(P, x0, zE0, L.zV - 1, ySup, A.marmore); for (let k = 0; k < 5; k++) coluna(P, x0, yP, zE0 + 1 + k * (L.zV - 2 - zE0) / 4, ySup - yP - 0.4, 0.38, k % 2 ? A.marmVerde : A.marmRosa, A.ouro); for (let k = 0; k < 4; k++) coluna(P, x0, ySup, zE0 + 1 + k * (L.zV - 2 - zE0) / 3, L.Hf - ySup - 3, 0.34, A.marmRosa, A.ouro); });
    P.caixa(W - 1.4, 0.4, 2.4, 0, ySup - 0.2, L.zV - 2.2, A.marmore); lajes.push({ x: 0, z: L.zV - 2.2, w: W - 1.4, d: 2.4, y: ySup });
    P.caixa(W - 1.4, 0.3, L.zF - L.zab - 1, 0, L.Hf - 2.5, (L.zF + L.zab) / 2, A.estuque);
    const tF = new T.Mesh(new (T.PlaneGeometry)(W * 0.5, (L.zV - L.zFo) * 0.8), A.teto); tF.rotation.x = Math.PI / 2; tF.position.set(0, L.Hf - 2.66, (L.zV + L.zFo) / 2); G.add(tF);
    /* paredes do foyer ↔ sala (com portas) e vestíbulo ↔ foyer */
    const parX = (z, vaos, h, mat) => { let x = -W / 2 + 0.7; vaos.concat([[W / 2 - 0.7, 0]]).forEach(([xc, w]) => { const x1 = xc - w / 2; if (x1 - x > 0.05) { P.caixa(x1 - x, h, 0.4, (x + x1) / 2, yP + h / 2, z, mat); paredes.push([x, z, x1, z, 0, h + yP, 0.4]); } x = xc + w / 2; }); };
    parX(L.zab + 0.5, [[-L.R * 0.55, 2.4], [L.R * 0.55, 2.4], [-(L.R + 3.6 + 2), 2.4], [L.R + 3.6 + 2, 2.4]], L.Hf - 3, A.parede);
    parX(L.zV, [[0, 7], [-W * 0.3, 3], [W * 0.3, 3]], L.Hf - 3, A.parede);
    /* vestíbulo: portas de vidro automáticas, bilheteria, chapelaria */
    const portas = []; [-1, 0, 1].forEach((k) => { const xc = k * 5, zD = L.zF - 1.2; P.caixa(4.4, 0.25, 0.25, xc, yP + 2.85, zD, B.cromo); [-1, 1].forEach((s) => { const m = new T.Mesh(new (T.BoxGeometry)(1.08, 2.7, 0.04), B.vidro); m.position.set(xc + s * 0.56, yP + 1.37, zD); G.add(m); const f = new T.Mesh(new (T.BoxGeometry)(1.1, 0.06, 0.06), B.cromo); f.position.set(0, -1.32, 0); m.add(f); portas.push({ m, x0: xc + s * 0.56, s, k: 0 }); }); });
    P.caixa(6, 2.6, 2, -W / 2 + 4.5, yP + 1.3, L.zV + 2.5, A.madeira); P.caixa(6, 1.2, 0.08, -W / 2 + 4.5, yP + 2.0, L.zV + 3.55, B.vidro); P.caixa(6, 1.1, 2, W / 2 - 4.5, yP + 0.55, L.zV + 2.5, A.madeira);
    /* banheiros (dois lados do foyer): azulejo, cabines, louças, bancada com espelho */
    Z('banheiros');
    [-1, 1].forEach((s) => { const x0 = s * (W / 2 - 0.7), x1 = s * (W / 2 - 7.5), z0 = L.zFo + 1, z1 = L.zFo + 9; P.caixa(0.15, 3, z1 - z0, x1, yP + 1.5, (z0 + z1) / 2, B.azulejo); paredes.push([x1, z0, x1, z0 + (z1 - z0) * 0.6, 0, yP + 3, 0.15]); P.caixa(Math.abs(x1 - x0), 3, 0.15, (x0 + x1) / 2, yP + 1.5, z1, B.azulejo); paredes.push([x0, z1, x1, z1, 0, yP + 3, 0.15]);
      for (let k = 0; k < 4; k++) { const z = z0 + 0.8 + k * 1.3; P.caixa(1.5, 2.1, 0.05, x0 - s * 0.8, yP + 1.15, z + 0.65, A.madeira); P.torno([[0, 0], [0.18, 0], [0.2, 0.38], [0.23, 0.42], [0, 0.42]], x0 - s * 0.45, yP, z, B.louca, { seg: 12 }); }
      P.caixa(0.6, 0.9, 5, x1 + s * 0.4, yP + 0.45, z0 + (z1 - z0) * 0.7, A.marmore); P.caixa(0.04, 1.2, 5, x1 + s * 0.08, yP + 1.7, z0 + (z1 - z0) * 0.7, B.espelho);
      const pl = new T.Mesh(new (T.PlaneGeometry)(0.6, 0.3), new T.MeshBasicMaterial({ map: placaWC(T, s < 0 ? 'WC ♀' : 'WC ♂') })); pl.position.set(x1 - s * 0.09, yP + 2.4, z0 + (z1 - z0) * 0.8); pl.rotation.y = -s * Math.PI / 2; G.add(pl); });
    /* climatização: difusores dourados no perímetro do teto da sala e grelhas de retorno sob as cadeiras */
    Z('sala'); for (let k = 0; k < 24; k++) { const p = pontoU(L, k / 23, L.R + prof - 0.6); P.caixa(0.8, 0.08, 0.4, p[0], L.yTeto - 0.035, p[1], A.ouro); }
    /* camarins nos fundos */
    Z('fundos'); for (let k = 0; k < 4; k++) { const x = -L.Wb / 2 + 3 + k * 4; P.caixa(0.12, 3, 5, x, yP + 1.5, -D / 2 + 4, A.parede); /* [378ª] penteadeira no chão e encostada na parede, espelho e lâmpadas nela (ficavam 40 cm no ar) */ P.caixa(3, 0.8, 0.6, x + 2, yP + 0.4, -D / 2 + 1.0, A.madeira); P.caixa(2.6, 1.0, 0.05, x + 2, yP + 1.4, -D / 2 + 0.72, B.espelho); for (let j = 0; j < 6; j++) P.esfera(0.05, x + 0.9 + j * 0.44, yP + 1.95, -D / 2 + 0.75, A.lampada, { seg: 6, segV: 4 }); }
    lajes.push({ x: 0, z: (L.zF - 0.7 + L.zab) / 2, w: W - 1.4, d: L.zF - 0.7 - L.zab, y: yP }, { x: 0, z: (L.zpf + L.zab) / 2, w: 2 * (L.R + 4), d: L.zab - L.zpf, y: yP }, ...[-1, 1].map((s) => ({ x: s * ((wF / 2 + L.R + 4) / 2), z: (L.zp + L.zpf) / 2, w: L.R + 4 - wF / 2, d: L.zpf - L.zp, y: yP })), ...[-1, 1].map((s) => ({ x: s * ((L.R + 4 + W / 2 - 0.7) / 2), z: (L.zab + L.zp) / 2, w: W / 2 - 0.7 - (L.R + 4), d: L.zab - L.zp, y: yP })), { x: 0, z: (L.zsb - D / 2) / 2, w: L.Wb - 1, d: L.zsb + D / 2, y: yP });
    Object.keys(zonas).forEach((n) => { zonas[n].P.finalizar(zonas[n].g); g.add(zonas[n].g); });
    /* plateia e camarotes: cadeiras instanciadas */
    const gC = cadeiraGeo(T, OD), pos = [], C0 = [0, L.zpf - 5];
    for (let r = 0; r < 40; r++) { const rad = (L.zpf + 1.4 - C0[1]) + r * 0.95, n = Math.floor(Math.PI * rad / 0.56); for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI * k / n, x = C0[0] + Math.sin(a) * rad, z = C0[1] + Math.cos(a) * rad; if (z < L.zpf + 1.2 || z > L.zfu - 1.0) continue; if (Math.abs(x) > meiaLargU(L, z) - 1.0) continue; if (Math.abs(x) < 0.6) continue; pos.push([x, L.rake(z), z, a]); } }
    for (let i = 0; i < L.niveis; i++) { const nB = Math.round((Math.PI * L.R + 2 * L.Ls) / 0.75); for (let k = 2; k < nB - 2; k++) [L.R + 0.8, L.R + 1.7].forEach((rr, j) => { if ((k + j) % 3 === 2) return; const p = pontoU(L, k / nB, rr), a = Math.atan2(p[0] - 0, p[1] - (L.zp)); pos.push([p[0], L.yTier(i) + j * 0.25, p[1], a]); }); }   /* [378ª] "partes voando": as poltronas dos camarotes ficavam 15 e 40 cm acima do piso; a segunda fila tem agora o degrau embaixo */
    const mC = plateiaSetores(T, gC, A.assento, pos, 'teatroGrupo:cadeiras'), m4 = new T.Matrix4(); zonas.sala.g.add(mC);   /* [236ª] setores */
    /* lustre central: anéis dourados, cristais e lâmpadas instanciados */
    const lus = new T.Group(); lus.position.set(0, L.yTeto - 4.2, L.zac + 1); zonas.sala.g.add(lus); const Ql = new OD.Pecas(T, K); const rL = Math.max(2.2, L.R * 0.2);
    for (let k = 0; k < 4; k++) Ql.toro(rL * (1 - k * 0.22), 0.07, 0, k * 0.65, 0, A.ouro, { rx: Math.PI / 2, seg: 36 }); Ql.cil(0.06, 0.06, 4.6, 0, 1.9, 0, A.ouro, { seg: 6 }); for (let k = 0; k < 4; k++) for (let q = 0; q < 3; q++) Ql.caixa(rL * (1 - k * 0.22) * 2, 0.05, 0.05, 0, k * 0.65, 0, A.ouro, { ry: q * Math.PI / 3 + k * 0.4 });   /* [378ª] haste até o teto e braços: os aros, os cristais e a bola de baixo pairavam em volta dela */ Ql.esfera(0.5, 0, -0.4, 0, A.ouro, { seg: 12, segV: 8 }); Ql.finalizar(lus);
    const cris = [], lamp = []; for (let k = 0; k < 4; k++) { const r = rL * (1 - k * 0.22), n = Math.round(28 * r / rL); for (let j = 0; j < n; j++) { const a = TAU * j / n; cris.push([Math.cos(a) * r, k * 0.65 - 0.35, Math.sin(a) * r]); cris.push([Math.cos(a + 0.1) * r * 0.97, k * 0.65 - 0.7, Math.sin(a + 0.1) * r * 0.97]); if (j % 2 === 0) lamp.push([Math.cos(a) * r, k * 0.65 + 0.15, Math.sin(a) * r]); } }
    const fio = new T.InstancedMesh(new T.PlaneGeometry(0.012, 1).translate(0, 0.5, 0), A.cristal, cris.length); cris.forEach((p, i) => { const k = Math.round((p[1] + 0.35) / 0.65 + 0.25), h = Math.max(0.05, k * 0.65 - p[1]); m4.makeRotationY(Math.atan2(p[0], p[2])); m4.scale(new T.Vector3(1, h, 1)); m4.setPosition(p[0], p[1], p[2]); fio.setMatrixAt(i, m4); }); lus.add(fio);   /* [378ª] fios dos cristais */
    const mCr = new T.InstancedMesh(new (T.OctahedronGeometry)(0.09), A.cristal, cris.length), mLa = new T.InstancedMesh(new (T.SphereGeometry)(0.09, 8, 6), A.lampada, lamp.length);
    cris.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); mCr.setMatrixAt(i, m4); }); lamp.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); mLa.setMatrixAt(i, m4); }); lus.add(mCr); lus.add(mLa);
    /* cortina (2 metades que recolhem para os lados), cenário (CanvasTexture), luzes */
    const cort = []; [-1, 1].forEach((s) => { const gr = new T.Group(); gr.position.set(s * pW / 2, yPal, zp - 0.3); const geo = new T.PlaneGeometry(pW / 2 + 0.3, pH, 40, 1), pp = geo.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i); pp.setZ(i, Math.sin((x + pW) * 9) * 0.09); } geo.translate(-s * (pW / 4 + 0.15), pH / 2, 0); geo.computeVertexNormals(); const m = new T.Mesh(geo, B.cortina); gr.add(m); zonas.palco.g.add(gr); cort.push(gr); });
    const cvC = document.createElement('canvas'); cvC.width = 1024; cvC.height = 512; const txC = new T.CanvasTexture(cvC); if (T.SRGBColorSpace) txC.colorSpace = T.SRGBColorSpace; B.cenario.map = txC; B.cenario.emissiveMap = txC; B.cenario.needsUpdate = true;
    const mCen = new T.Mesh(new (T.PlaneGeometry)(pW + 4, pH + 2), B.cenario); mCen.position.set(0, yPal + (pH + 2) / 2, zs1 + 1.2); zonas.palco.g.add(mCen); desenharCenario(cvC, 'concerto'); txC.needsUpdate = true;
    const luzes = luzesSala(T, g, L, lus.position);
    const robos = new T.Group(); robos.name = 'teatroGrupo:robos'; zonas.palco.g.add(robos);
    const cull = window.InteriorCulling ? InteriorCulling.criar(Object.keys(zonas).map((n) => ({ nome: n, g: zonas[n].g }))) : null;
    return { g, cull, zonas, poligonos, paredes, lajes: lajes.filter((x) => x.w && x.d > 0.05), rampas, portas, cort, cen: { cv: cvC, tx: txC, atual: 'concerto' }, luzes, robos, Ms, lampadas: mLa, cristais: mCr };
  }
  function pontoU(L, t, r) { const lin = L.Ls, arc = Math.PI * r, tot = 2 * lin + arc, s = t * tot; if (s < lin) return [r, L.zac - L.Ls + s]; if (s < lin + arc) { const a = (s - lin) / r; return [r * Math.cos(a), L.zac + r * Math.sin(a)]; } return [-r, L.zac - (s - lin - arc)]; }
  function cadeiraGeo(T, OD) { const it = [], b = (w, h, d, x, y, z, rx) => { const g = new T.BoxGeometry(w, h, d), m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, 0, 0)), new T.Vector3(1, 1, 1)); it.push({ geo: g, m }); }; b(0.5, 0.1, 0.45, 0, 0.45, 0); b(0.5, 0.6, 0.08, 0, 0.78, 0.24, -0.12); b(0.06, 0.25, 0.45, -0.27, 0.6, 0); b(0.06, 0.25, 0.45, 0.27, 0.6, 0); b(0.4, 0.4, 0.06, 0, 0.2, 0.15); return OD.juntar(T, it); }
  function placaWC(T, txt) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = 'bold 64px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 66); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; }
  function luzesSala(T, g, L, posLustre) {
    const P = L.palco, y = P.y, out = { spots: [], casa: null };
    [[0, 0xffffff], [-P.w * 0.35, 0xffffff], [P.w * 0.35, 0xffffff]].forEach(([dx, cor], i) => { const s = new T.SpotLight(cor, 0, 60, i ? 0.32 : 0.42, 0.5, 1.2); s.position.set(P.x + dx * 0.4, y + 14, P.z + (P.central ? 0 : 16)); s.target.position.set(P.x + dx, y, P.z); s.castShadow = false; g.add(s); g.add(s.target); out.spots.push(s); });
    if (posLustre) { const p = new T.PointLight(0xffe2b0, 0, 50, 1.5); p.position.copy(posLustre); g.add(p); out.casa = p; }
    return out;
  }
  function desenharCenario(cv, tipo) {
    if (gancho('cenario', cv, tipo)) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, grad = (a, b) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
    const estrelas = (n) => { g.fillStyle = '#fff'; for (let i = 0; i < n; i++) g.fillRect(Math.random() * W, Math.random() * H * 0.6, 2, 2); };
    if (tipo === 'castelo') { grad('#0b1026', '#1e293b'); estrelas(120); g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(W * 0.8, H * 0.2, 40, 0, TAU); g.fill(); g.fillStyle = '#0f172a'; g.fillRect(W * 0.1, H * 0.45, W * 0.8, H * 0.55); [0.12, 0.3, 0.62, 0.82].forEach((x) => { g.fillRect(W * x, H * 0.25, W * 0.08, H * 0.75); for (let k = 0; k < 4; k++) g.fillRect(W * x + k * W * 0.022, H * 0.22, W * 0.012, H * 0.04); }); for (let k = 0; k < 30; k++) g.fillRect(W * 0.1 + k * W * 0.027, H * 0.42, W * 0.014, H * 0.04); g.fillStyle = '#fbbf24'; [[0.15, 0.4], [0.33, 0.5], [0.65, 0.38], [0.5, 0.6]].forEach(([x, y]) => g.fillRect(W * x, H * y, 10, 16)); }
    else if (tipo === 'salao') { grad('#451a03', '#1c0a00'); for (let i = 0; i < 6; i++) { g.fillStyle = '#d4af37'; g.fillRect(W * (0.08 + i * 0.17), H * 0.1, 26, H * 0.75); g.fillStyle = '#7f1d1d'; g.fillRect(W * (0.08 + i * 0.17) + 30, H * 0.1, W * 0.12, H * 0.45); } for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#e7dfd0' : '#292524'; g.fillRect(i * W / 12, H * 0.85 + j * H * 0.05, W / 12, H * 0.05); } }
    else if (tipo === 'jardim') { grad('#0b1a3a', '#052e16'); estrelas(160); g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(W * 0.2, H * 0.18, 30, 0, TAU); g.fill(); g.fillStyle = '#14532d'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(W * i / 8, H * 0.8, 90, 0, TAU); g.fill(); } g.fillStyle = '#a8a29e'; g.fillRect(W * 0.66, H * 0.2, W * 0.28, H * 0.6); g.fillStyle = '#fde68a'; g.fillRect(W * 0.74, H * 0.28, W * 0.1, H * 0.16); g.fillStyle = '#78716c'; g.fillRect(W * 0.62, H * 0.46, W * 0.34, 14); }
    else if (tipo === 'tumulo') { grad('#0c0a09', '#1c1917'); g.fillStyle = '#292524'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(W * (0.15 + i * 0.23), H * 0.55, W * 0.1, Math.PI, 0); g.lineTo(W * (0.25 + i * 0.23), H); g.lineTo(W * (0.05 + i * 0.23), H); g.fill(); } g.fillStyle = '#57534e'; g.fillRect(W * 0.35, H * 0.7, W * 0.3, H * 0.12); g.fillStyle = '#fbbf24'; [0.3, 0.7].forEach((x) => { g.fillRect(W * x, H * 0.62, 8, 40); g.beginPath(); g.arc(W * x + 4, H * 0.6, 7, 0, TAU); g.fill(); }); }
    else if (tipo === 'charneca') { grad('#052e16', '#1a2e05'); g.strokeStyle = '#ecfccb'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.7, 0); g.lineTo(W * 0.66, H * 0.2); g.lineTo(W * 0.72, H * 0.24); g.lineTo(W * 0.64, H * 0.45); g.stroke(); g.fillStyle = '#1c1917'; g.beginPath(); g.moveTo(0, H * 0.75); for (let i = 0; i <= 10; i++) g.lineTo(W * i / 10, H * (0.7 + 0.08 * Math.sin(i * 1.7))); g.lineTo(W, H); g.lineTo(0, H); g.fill(); g.fillRect(W * 0.3, H * 0.4, 14, H * 0.35); g.lineWidth = 8; g.strokeStyle = '#1c1917'; g.beginPath(); g.moveTo(W * 0.3 + 7, H * 0.45); g.lineTo(W * 0.22, H * 0.3); g.moveTo(W * 0.3 + 7, H * 0.5); g.lineTo(W * 0.4, H * 0.32); g.stroke(); }
    else if (tipo === 'roca') { grad('#78350f', '#451a03'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#92400e' : '#7c2d12'; g.fillRect(i * W / 16, 0, W / 16, H * 0.8); } g.fillStyle = '#7dd3fc'; g.fillRect(W * 0.4, H * 0.15, W * 0.2, H * 0.3); g.fillStyle = '#65a30d'; g.beginPath(); g.ellipse(W * 0.5, H * 0.45, W * 0.12, H * 0.08, 0, Math.PI, 0); g.fill(); g.fillStyle = '#a16207'; g.fillRect(0, H * 0.8, W, H * 0.2); }
    else if (tipo === 'cais') { grad('#7c2d12', '#0c4a6e'); g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(W * 0.5, H * 0.5, 60, Math.PI, 0); g.fill(); g.fillStyle = '#0369a1'; g.fillRect(0, H * 0.5, W, H * 0.5); g.fillStyle = '#450a0a'; g.beginPath(); g.moveTo(W * 0.05, H * 0.6); g.lineTo(W * 0.38, H * 0.6); g.lineTo(W * 0.34, H * 0.7); g.lineTo(W * 0.09, H * 0.7); g.fill(); g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(W * 0.62, H * 0.6); g.lineTo(W * 0.95, H * 0.6); g.lineTo(W * 0.91, H * 0.7); g.lineTo(W * 0.66, H * 0.7); g.fill(); g.fillStyle = '#d4af37'; g.fillRect(W * 0.78, H * 0.3, 6, H * 0.3); g.fillStyle = '#1c1917'; g.fillRect(W * 0.2, H * 0.3, 6, H * 0.3); g.fillStyle = '#57534e'; g.fillRect(0, H * 0.85, W, H * 0.15); }
    else { grad('#78350f', '#3b1d08'); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#a16207' : '#92400e'; g.beginPath(); g.moveTo(W * i / 9, 0); g.lineTo(W * (i + 1) / 9, 0); g.lineTo(W * (0.3 + i * 0.045), H); g.lineTo(W * (0.3 + (i - 1) * 0.045), H); g.fill(); } }
  }

  /* ═════════════════════════════ RUNTIME ═════════════════════════════ */
  /* [236ª] Plateia em SETORES: uma InstancedMesh por célula de 8 × 8 m (antes, as ~1.800 cadeiras do Colón eram UMA InstancedMesh — o
     frustum culling do three.js testa a esfera envolvente do conjunto inteiro, então bastava uma cadeira na tela para desenhar todas). Cada
     setor ganha a própria esfera envolvente; os que ficam fora do campo de visão (ou além do corte de distância) nem vão para a GPU. */
  function plateiaSetores(T, geo, mat, pos, nome, cel) {
    cel = cel || 8; const grupos = new Map();
    pos.forEach((p) => { const k = Math.floor(p[0] / cel) + ',' + Math.floor(p[2] / cel); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(p); });
    const G = new T.Group(); G.name = nome; G.userData.setoresN = grupos.size;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s1 = new T.Vector3(1, 1, 1);
    grupos.forEach((lista, k) => {
      const im = new T.InstancedMesh(geo, mat, lista.length); im.name = nome + ':' + k;
      lista.forEach(([x, y, z, a], i) => { e.set(0, a, 0); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, s1); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere(); G.add(im);
    });
    return G;
  }

  const RT = new Map();
  function depois(g0, c) {
    const tipo = c.obj.tipo, L = LAY(tipo), ant = RT.get(c.obj.id), R = { id: c.obj.id, obj: c.obj, tipo, L, g: g0, eng: c.engine, T: c.T, int: null, tFora: 0, dim: 1, dimAlvo: 1, palcoLuz: 0, palcoAlvo: 0, cortK: 0, cortAlvo: 0, show: ant ? ant.show : null, ultimoDia: ant ? ant.ultimoDia : -1 };
    if (ant && ant.int) descartarInterior(ant);
    if (!c.wf) cartazes(g0, c, L, R);
    if (L.fam !== 'italiano' && !c.wf) R.fixo = construirFixo(R, g0);
    RT.set(R.id, R);
  }
  /** Teatros sem interior separado: cadeiras/luzes/robôs ficam com o objeto (montados ao chegar perto). */
  function construirFixo(R, g0) { return { g0 }; }
  function montarLeve(R) {
    const L = R.L, T = R.T, g = new T.Group(); g.name = 'teatroGrupo:leve'; const OD_ = OD, K = OD_.kit(R.eng, false), Ms = matsSala(T), B = Ms.palco;
    const pos = [], gC = cadeiraGeo(T, OD_);
    if (L.fam === 'elisabetano') { for (let i = 0; i < 20; i++) { if (i === 0) continue; const am = TAU * (i + 0.5) / 20; [3.2, 6.2].forEach((y) => { for (let k = 0; k < 2; k++) { const r = 12.4 + k * 1.2; for (let j = -1; j <= 1; j++) { const a = am + j * 0.08; pos.push([Math.sin(a) * r, y + 0.1 + k * 0.3, Math.cos(a) * r, a + Math.PI]); } } }); } }
    else if (L.fam === 'arena') { [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([sx, sz]) => { for (let r = 0; r < 8; r++) { const d = 6.5 + r * 0.95, n = Math.floor((16 + r * 1.9) / 0.6); for (let k = 0; k < n; k++) { const t = -((16 + r * 1.9) / 2) + 0.3 + k * 0.6; const x = sz ? t : sx * d + sx * 0.1, z = -2 + (sz ? sz * d : t); pos.push([x, 0.45 * (r + 1), z, Math.atan2(-x, -(z + 2)) + Math.PI]); } } }); }
    else if (L.fam === 'blackbox') { for (let r = 0; r < 6; r++) for (let k = 0; k < 22; k++) pos.push([-6.3 + k * 0.6, 0.42 * (r + 1), 3 + r * 0.9, 0]); }
    else { for (let k = 0; k < 22; k++) { const r = 9.5 + (30 - 9.5) * (k + 0.5) / 22, n = Math.floor(Math.PI * r / 1.1); for (let j = 0; j <= n; j++) { const a = -Math.PI / 2 + Math.PI * j / n; if (Math.abs(a) < 0.04 || Math.abs(Math.abs(a) - 0.5) < 0.03) continue; if (j % 3) continue; pos.push([Math.sin(a) * r, 0.42 * (k + 1) - 0.4, Math.cos(a) * r, a]); } } }
    if (L.fam !== 'anfiteatro' && pos.length) g.add(plateiaSetores(T, gC, Ms.sala.assento, pos, 'teatroGrupo:cadeiras'));   /* [236ª] setores */
    const cvC = document.createElement('canvas'); cvC.width = 1024; cvC.height = 512; const txC = new T.CanvasTexture(cvC); if (T.SRGBColorSpace) txC.colorSpace = T.SRGBColorSpace; B.cenario.map = txC; B.cenario.emissiveMap = txC; desenharCenario(cvC, 'concerto'); txC.needsUpdate = true;
    const P = L.palco; if (!P.central) { const mCen = new T.Mesh(new (T.PlaneGeometry)(P.w + 2, 6), B.cenario); mCen.position.set(P.x, P.y + 3, P.z - P.d / 2 - 0.6); if (L.fam !== 'anfiteatro') g.add(mCen);   /* [378ª] no anfiteatro o fundo é a própria skené (o telão ficava dentro da parede dela) */ if (L.fam === 'blackbox') { const it = [], bx = (w, h, x, y) => it.push({ geo: new (T.BoxGeometry)(w, h, 0.05), m: new T.Matrix4().makeTranslation(x, y, 0) }), yt = L.H - 0.2; bx(P.w + 2.1, 0.06, 0, P.y + 6.03); [-0.45, 0, 0.45].forEach((f) => bx(0.03, yt - P.y - 6.03, f * P.w, (yt + P.y + 6.03) / 2)); const vara = new T.Mesh(OD_.juntar(T, it), K.metal(0x6b7280)); vara.position.set(P.x, 0, P.z - P.d / 2 - 0.62); g.add(vara); } }   /* [378ª] a tela do cenário pendurada numa vara com três cabos */
    const luzes = luzesSala(T, g, L, null), robos = new T.Group(); g.add(robos);
    R.g.add(g); return { g, paredes: [], lajes: [], rampas: [], portas: [], cort: [], cen: { cv: cvC, tx: txC, atual: 'concerto' }, luzes, robos, Ms, leve: true };
  }
  function descartarInterior(R) {
    const I = R.int; if (!I) return; (R.atores || []).concat(R.musicos || []).forEach((a) => { try { a.H.dispose(); } catch (e) { /* ignora */ } }); R.atores = []; R.musicos = [];
    I.g.parent && I.g.parent.remove(I.g); I.g.traverse((x) => { if (x.userData && x.userData.roboHumanoide) return; if (x.geometry) x.geometry.dispose(); }); I.Ms.todos.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); if (I.cen && I.cen.tx) I.cen.tx.dispose();
    if (window.Estruturas) Estruturas.extra(R.obj, 'interior', null); R.int = null; legenda(null); gancho('fim', R);
  }
  function camLocal(R, cam) { R.g.updateWorldMatrix(true, false); const inv = R._inv || (R._inv = new R.T.Matrix4()); inv.copy(R.g.matrixWorld).invert(); const v = (R._v || (R._v = new R.T.Vector3())).set(cam.x, cam.y, cam.z).applyMatrix4(inv); return v; }
  function dentro(R, p, margem) { const L = R.L; return Math.abs(p.x) < L.W / 2 + margem && p.z < L.D / 2 + (L.fam === 'italiano' ? 9 : margem) && p.z > -L.D / 2 - margem && p.y < (L.torreH || L.H) + 8; }
  function naSala(R, p) { const L = R.L; if (L.fam !== 'italiano') return Math.abs(p.x) < L.W / 2 + 4 && Math.abs(p.z) < L.D / 2 + 4; return p.z < L.zab + 1 && p.z > L.zsb - 1 && Math.abs(p.x) < L.R + 5; }

  let _tq = 0;
  function quadro(dt, view) {
    if (!RT.size) return; const eng = view && view._engine; if (eng && !eng._rdCidade && window.ODPredio && ODPredio.instalarDistanciaCidade) ODPredio.instalarDistanciaCidade(eng);   /* vistos de longe (neblina/corte até a distância da cidade) */
    const agoraMs = performance.now(), dtR = Math.min(1, Math.max(0, (agoraMs - (quadro._t || agoraMs)) / 1000)); quadro._t = agoraMs; dt = Math.min(0.05, dt || 0.016); _tq += dtR; const cam = view && view._camera; if (!cam) return;   /* transições e espetáculo em tempo real (dtR), mesmo com poucos quadros por segundo */
    RT.forEach((R, id) => {
      if (!R.g.parent) { if (R.int) descartarInterior(R); if (R.show) encerrarShow(R, true); RT.delete(id); return; }
      if (Math.floor(_tq) !== R._qs) { R._qs = Math.floor(_tq); atualizarCartaz(R); programar(R); }
      const p = camLocal(R, cam), perto = R.L.fam === 'italiano' ? dentro(R, p, 1.5) : Math.hypot(p.x, p.z) < Math.max(R.L.W, R.L.D) * 1.6;
      if (perto) { R.tFora = 0; if (!R.int) { R.int = R.L.fam === 'italiano' ? construirInterior(R) : montarLeve(R); if (R.int.g.parent !== R.g) R.g.add(R.int.g); if (window.Estruturas && !R.int.leve) Estruturas.extra(R.obj, 'interior', { paredes: R.int.paredes, lajes: R.int.lajes, rampas: R.int.rampas, poligonos: R.int.poligonos || [] }); aplicarCena(R, true); } }
      else if (R.int) { R.tFora += dtR; if (R.tFora > 1) descartarInterior(R); }
      R.naSala = !!(R.int && naSala(R, p));
      if (R.show) passoShow(R, dtR);
      if (!R.int) return; const I = R.int;
      /* portas de vidro automáticas */
      I.portas.forEach((pt) => { const d = Math.hypot(p.x - (pt.x0 - pt.s * 0.56), p.z - pt.m.position.z), alvo = d < 3.5 || R.portasAbertas ? 1 : 0; pt.k += (alvo - pt.k) * Math.min(1, dtR * 4); pt.m.position.x = pt.x0 + pt.s * 1.02 * pt.k; });
      /* luz da plateia / palco / cortina */
      const ddim = R.dimAlvo - R.dim; if (Math.abs(ddim) > 1e-3) { R.dim += Math.sign(ddim) * Math.min(Math.abs(ddim), dtR / 3); aplicarDim(R); }
      const dpl = R.palcoAlvo - R.palcoLuz; if (Math.abs(dpl) > 1e-3) { R.palcoLuz += Math.sign(dpl) * Math.min(Math.abs(dpl), dtR / 2); aplicarPalco(R); }
      const dc = R.cortAlvo - R.cortK; if (Math.abs(dc) > 1e-3) { R.cortK += Math.sign(dc) * Math.min(Math.abs(dc), dtR / 2.5); I.cort.forEach((gr) => { gr.scale.x = 1 - 0.86 * (R.cortK < 0.5 ? 2 * R.cortK * R.cortK : 1 - Math.pow(-2 * R.cortK + 2, 2) / 2); }); }
      animarRobos(R, dtR); gancho('quadro', R, dtR);
      if (I.cull) I.cull.passo(view);   /* [234ª] distância de renderização dentro do prédio */
    });
    if (eng) eng._semNeblinaInterior = [...RT.values()].some((R) => R.int && !R.int.leve && R.naSala);
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  function aplicarDim(R) { if (!R.int) return; const f = 0.06 + 0.94 * R.dim; Object.values(R.int.Ms.sala).forEach((m) => { const b = m.userData.base; if (!b) return; m.color.copy(b.c).multiplyScalar(f); if (b.e) m.emissiveIntensity = b.ei * (m === R.int.Ms.sala.lampada || m === R.int.Ms.sala.cristal ? R.dim : f); }); if (R.int.luzes.casa) R.int.luzes.casa.intensity = 60 * R.dim; }
  function aplicarPalco(R) { if (!R.int) return; const c = R.corAto || 0xffffff, it = R.intAto || 1; R.int.luzes.spots.forEach((s, i) => { s.color.setHex(i ? c : 0xffffff); s.intensity = R.palcoLuz * (i ? 380 : 520) * it; }); const rb = R.int.Ms.palco.ribalta; rb.emissiveIntensity = 0.3 + 1.6 * R.palcoLuz; }
  function aplicarCena(R, tudo) { if (!R.int) return; aplicarDim(R); aplicarPalco(R); R.int.cort.forEach((gr) => { gr.scale.x = 1 - 0.86 * R.cortK; }); if (R.cenAtual && R.int.cen.atual !== R.cenAtual) { desenharCenario(R.int.cen.cv, R.cenAtual); R.int.cen.tx.needsUpdate = true; R.int.cen.atual = R.cenAtual; } if (tudo && R.show) criarRobos(R); }

  /* ═════════════════════════════ ESPETÁCULO ═════════════════════════════ */
  function programar(R) { const a = agora(); if (R.show || a.h < 20 || a.h > 20.5 || R.ultimoDia === a.dia) return; R.ultimoDia = a.dia; const e = eventoDoDia(a.dia, a.sem); iniciar(R.id, e.tipo, e.tipo === 'peca' ? e.peca : null, e.obras); }
  function iniciar(id, tipo, pecaId, obras) {
    const R = RT.get(id); if (!R) return null; if (R.show) encerrarShow(R, true); const a = agora();
    const S = R.show = { tipo: tipo || 'peca', fase: 'sinais', t: 0, t0: performance.now() / 1000, ato: 0, fala: -1, falas: 0 };
    if (S.tipo === 'peca') { S.peca = PECAS.find((p) => p.id === pecaId) || PECAS[a.dia % PECAS.length]; S.titulo = S.peca.titulo; } else { S.obras = (obras || CONCERTOS[0]).slice(); S.titulo = 'Concerto da Orquestra Robô'; S.iObra = -1; }
    R.cortAlvo = 0; R.dimAlvo = 1; R.palcoAlvo = 0.25; R.cenAtual = S.tipo === 'peca' ? S.peca.atos[0].cen : 'concerto'; R.corAto = 0xffffff; R.intAto = 1; aplicarCena(R, true); som(R); return S;
  }
  function encerrarShow(R, imediato) { const S = R.show; if (!S) return; gancho('fim', R); if (S.audio) { try { S.audio.parar(); } catch (e) { /* ignora */ } } try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignora */ } (R.atores || []).concat(R.musicos || []).forEach((x) => { try { x.H.dispose(); } catch (e) { /* ignora */ } }); R.atores = []; R.musicos = []; R.show = null; if (imediato) { R.dimAlvo = 1; R.palcoAlvo = 0; R.cortAlvo = 0; } legenda(null); }
  /** fonte espacial no palco com a acústica da sala */
  function som(R) {
    const S = R.show, A = AM(); if (!S || S.audio) return; if (window.__busInstrumentos) window.__busInstrumentos(A);
    const P = R.L.palco; R.g.updateWorldMatrix(true, false); const w = new R.T.Vector3(P.x, P.y + 2, P.z).applyMatrix4(R.g.matrixWorld);
    const montar = (ctx, dest) => { const vol = ctx.createGain(); vol.gain.value = 1; vol.connect(dest); const sl = Som.sala(ctx, vol, TIPOS[R.tipo].tr || 1.5); S.ctx = ctx; S.ent = sl.ent; S.vol = vol; S.cv = sl.cv; return { parar() { try { vol.disconnect(); } catch (e) { /* ignora */ } S.ctx = null; S.ent = null; } }; };
    if (A && A.createSpatialSource && A.pronto && A.pronto()) { const sid = 'teatro:' + R.id; A.createSpatialSource({ x: w.x, y: w.y, z: w.z }, montar, { id: sid, cat: 'instrumentos', continuo: false, refDistance: 14, rolloff: 0.6 }); S.audio = { parar() { try { A.remover(sid); } catch (e) { /* ignora */ } } }; }
    else { try { const C = Som._ctx || (Som._ctx = new (window.AudioContext || window.webkitAudioContext)()); const h = montar(C, C.destination); S.audio = h; } catch (e) { S.audio = null; } }
  }
  function legenda(txt) { let d = document.getElementById('legendaTeatro'); if (!txt) { if (d) d.remove(); return; } if (!d) { d = document.createElement('div'); d.id = 'legendaTeatro'; d.style.cssText = 'position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:9996;max-width:80vw;background:rgba(0,0,0,.72);color:#fef3c7;font:16px Georgia,serif;padding:8px 16px;border-radius:8px;text-align:center;pointer-events:none'; document.body.appendChild(d); } d.innerHTML = txt; }
  function falar(R, texto, ator) {
    const S = R.show; S.falaOk = false; S.falaT0 = S.tt || 0; S.falaEst = 1.4 + texto.length * 0.062;
    const ss = window.speechSynthesis; if (!ss || !window.SpeechSynthesisUtterance || !R.naSala) { S.falaOk = 'timer'; return; }
    try { ss.cancel(); const u = new SpeechSynthesisUtterance(texto.replace(/\s*\([^)]*\d[^)]*\)\s*$/, '')); u.lang = 'pt-BR'; const vz = (ss.getVoices() || []).find((v) => /pt[-_]BR/i.test(v.lang)) || (ss.getVoices() || []).find((v) => /^pt/i.test(v.lang)); if (vz) u.voice = vz; u.pitch = cl(ator ? ator[2] : 1, 0.1, 2); u.rate = S.ritmoFala || 0.98; u.volume = 1; u.onend = () => { S.falaOk = true; }; u.onerror = () => { S.falaOk = 'timer'; }; ss.speak(u); } catch (e) { S.falaOk = 'timer'; }
  }
  function falaTerminou(S) { const t = (S.tt || 0) - S.falaT0; if (t > S.falaEst * 2.5 + 3) return true; if (S.falaOk === true) return t > 0.6; if (S.falaOk === 'timer') return t > S.falaEst; return false; }
  function passoShow(R, dt) {
    dt *= ENG.velocidade || 1; const S = R.show, A = S.ctx; S.t += dt; S.tt = (S.tt || 0) + dt; const fase = (f) => { S.fase = f; S.t = 0; };
    if (S.fase === 'sinais') { [0, 2.2, 4.4].forEach((t, k) => { if (S.t >= t && !(S['s' + k])) { S['s' + k] = true; if (A && S.ent) Som.campainha(A, S.ent, A.currentTime); } }); if (S.t > 6.5) { fase('escurecer'); R.dimAlvo = 0; R.palcoAlvo = 1; } }
    else if (S.fase === 'escurecer') { if (S.t > 3) { fase('abrir'); R.cortAlvo = 1; if (S.tipo === 'peca') luzAto(R); } }
    else if (S.fase === 'abrir') { if (S.t > 2.6) fase(S.tipo === 'peca' ? 'ato' : 'musica'); }
    else if (S.fase === 'ato') {
      if (S.segurar > 0) { S.segurar -= dt; return; }   /* [235ª] a encenação pode segurar a próxima fala (golpes, cruz subindo…) */
      const ato = S.peca.atos[S.ato]; if (S.fala < 0 || falaTerminou(S)) { S.fala++; if (S.fala >= ato.falas.length) { if (S.ato + 1 < S.peca.atos.length) { fase('entreato'); R.cortAlvo = 0; legenda(null); } else { fase('fechar'); R.cortAlvo = 0; legenda(null); } return; }
        const [ai, txt] = ato.falas[S.fala], at = S.peca.elenco[ai]; S.falas++; S.falante = ai; falar(R, txt, at); if (R.naSala) legenda('<b>' + esc(at[0]) + ':</b> ' + esc(txt)); else legenda(null); gesto(R, ai); gancho('fala', R, S, S.fala); }
    }
    else if (S.fase === 'entreato') { if (S.t > 3) { S.ato++; S.fala = -1; R.cenAtual = S.peca.atos[S.ato].cen; luzAto(R); aplicarCena(R); reposicionar(R); gancho('ato', R, S); R.cortAlvo = 1; fase('abrir'); } }
    else if (S.fase === 'musica') {
      const tp = performance.now() / 1000;
      if (!S.arr || tp > S.fimObra + 1.5) {
        S.iObra++; if (S.iObra >= S.obras.length) { fase('fechar'); R.cortAlvo = 0; legenda(null); return; }
        const ob = OBRAS[S.obras[S.iObra]]; S.arr = arranjo(ob); S.obraAtual = ob; S.beat = 60 / ob.bpm; S.inicio = tp + 2.2; S.fimObra = S.inicio + S.arr.fim * S.beat; S.idx = {};
        if (R.naSala) legenda('🎼 <b>' + esc(ob.compositor.split(' (')[0]) + '</b> — ' + esc(ob.titulo)); else legenda(null);
      }
      agendar(R, tp);
    }
    else if (S.fase === 'fechar') { if (S.t > 2.6) { fase('aplausos'); if (A && S.ent) Som.aplausos(A, S.ent, A.currentTime, 6); (R.atores || []).forEach((a) => { if (!a.poseFixa) a.H.tocar('acenar', 0.2); }); } }
    else if (S.fase === 'aplausos') { if (S.t > 6) { fase('acender'); R.dimAlvo = 1; R.palcoAlvo = 0.2; } }
    else if (S.fase === 'acender') { if (S.t > 3) { S.terminou = true; const r = { titulo: S.titulo, falas: S.falas, obras: S.obras }; R.ultimoShow = r; encerrarShow(R, false); R.palcoAlvo = 0; } }
  }
  function luzAto(R) { const S = R.show; if (!S || S.tipo !== 'peca') return; const ato = S.peca.atos[S.ato]; R.corAto = ato.luz; R.intAto = ato.int; aplicarPalco(R); }
  /** agenda as notas da obra atual num horizonte de 0,4 s (relógio do áudio) */
  function agendar(R, tp) {
    const S = R.show, A = S.ctx; if (!S.arr) return; const ate = tp + 0.4; S.ativos = S.ativos || {};
    Object.keys(S.arr.partes).forEach((k) => { const l = S.arr.partes[k]; let i = S.idx[k] || 0; while (i < l.length && S.inicio + l[i][0] * S.beat < ate) { const [b, m, d] = l[i++]; const t = S.inicio + b * S.beat; if (A && S.ent && t >= tp - 0.05) Som.nota(A, S.ent, INST[k], m, A.currentTime + Math.max(0, t - tp), d * S.beat * 0.95, k === 'timpanos' ? 0.8 : 0.7); (S.notasNaipe = S.notasNaipe || {})[k] = (S.notasNaipe[k] || 0) + 1; } S.idx[k] = i; S.ativos[k] = l.some(([b, , d]) => { const t0 = S.inicio + b * S.beat; return tp >= t0 && tp < t0 + d * S.beat; }); });
    S.beatAtual = (tp - S.inicio) / S.beat;
  }


  /* ═════════════════════════════ ROBÔS ═════════════════════════════ */
  function criarRobos(R) {
    const S = R.show, I = R.int, H = window.Humanoide; if (!S || !I || !H) return; (R.atores || []).concat(R.musicos || []).forEach((x) => { try { x.H.dispose(); } catch (e) { /* ignora */ } }); R.atores = []; R.musicos = [];
    const P = R.L.palco, T = R.T;
    if (S.tipo === 'peca') { S.peca.elenco.forEach((at, i) => { const h = H.criar(T, { papel: 'artista', cor: at[1] }); const n = S.peca.elenco.length, x = P.x + (i - (n - 1) / 2) * Math.min(2.4, P.w / n), z = P.z + (i % 2 ? -1 : 0.6); h.g.position.set(x, P.y, z); h.g.rotation.y = -Math.PI / 2; h.g.userData.roboHumanoide = true; I.robos.add(h.g); figurino(T, h, at, i); R.atores.push({ H: h, alvo: { x, z }, i }); }); gancho('robos', R, S); }
    else {
      const naipes = [['violinos1', -1, 0, 5], ['violinos2', -1, 1, 4], ['violas', 1, 0, 3], ['violoncelos', 1, 1, 3], ['contrabaixos', 1, 2, 2], ['flautas', 0, 2, 2], ['trompas', 0, 3, 2], ['timpanos', 0, 4, 1]];
      naipes.forEach(([k, lado, fila, n]) => { for (let j = 0; j < n; j++) { const h = H.criar(T, { papel: 'artista', cor: 0x111111 }); const r = 3.2 + fila * 1.3, ang = (lado === 0 ? (j - (n - 1) / 2) * 0.22 : lado * (0.35 + j * 0.2)), x = P.x + Math.sin(ang) * r, z = P.z + 2.5 - Math.cos(ang) * r; h.g.position.set(x, P.y, z); h.g.rotation.y = Math.atan2(-((P.z + 3.5) - z), (P.x - x)); h.g.userData.roboHumanoide = true; I.robos.add(h.g); const sentado = k !== 'contrabaixos' && k !== 'timpanos'; instrumento(T, h, k, sentado); R.musicos.push({ H: h, naipe: k, sentado, fase: Math.random() * 6 }); } });
      const m = H.criar(T, { papel: 'artista', cor: 0x0a0a0a }); m.g.position.set(P.x, P.y + 0.3, P.z + 3.5); m.g.rotation.y = Math.PI / 2; m.g.userData.roboHumanoide = true; I.robos.add(m.g); const pod = new T.Mesh(new (T.BoxGeometry)(1, 0.3, 1), new T.MeshStandardMaterial({ color: 0x3f2a16 })); pod.position.set(P.x, P.y + 0.15, P.z + 3.5); I.robos.add(pod); const bat = new T.Mesh(new (T.CylinderGeometry)(0.005, 0.008, 0.45, 5), new T.MeshStandardMaterial({ color: 0xf8fafc })); bat.position.set(0.05, -0.12, 0); bat.rotation.z = Math.PI / 2; m.juntas.maoD.add(bat); R.musicos.push({ H: m, naipe: 'maestro' });
    }
  }
  function figurino(T, h, at, i) { const cap = new T.Mesh(new (T.CylinderGeometry)(0.2, 0.42, 1.0, 10, 1, true), new T.MeshStandardMaterial({ color: at[1], roughness: 0.8, side: T.DoubleSide })); cap.position.set(-0.05, 0.25, 0); h.juntas.tronco.add(cap); if (/Rei|Cláudio|Fidalgo|Juiz|Lady/.test(at[0])) { const c = new T.Mesh(new (T.CylinderGeometry)(0.13, 0.12, 0.1, 8, 1, true), new T.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })); c.position.set(0, 0.27, 0); h.juntas.cabeca.add(c); } void i; }
  function instrumento(T, h, k, sentado) {
    const J = h.juntas, mad = new T.MeshStandardMaterial({ color: 0x7c3f12, roughness: 0.4 }), ouro = new T.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.3 });
    if (sentado) { J.pelve.position.y = 0.55; ['E', 'D'].forEach((s) => { J['quadril' + s].rotation.z = 1.5; J['joelho' + s].rotation.z = -1.5; }); const cad = new T.Mesh(new (T.BoxGeometry)(0.45, 0.45, 0.45), new T.MeshStandardMaterial({ color: 0x1f2937 })); cad.position.set(-0.05, 0.22, 0); h.g.add(cad); }
    if (/violinos|violas/.test(k)) { const v = new T.Mesh(new (T.BoxGeometry)(k === 'violas' ? 0.42 : 0.36, 0.05, 0.14), mad); v.position.set(0.12, -0.08, 0); J.maoE.add(v); }
    else if (k === 'violoncelos') { const v = new T.Mesh(new (T.BoxGeometry)(0.22, 0.75, 0.42), mad); v.position.set(0.32, 0.6, 0); h.g.add(v); }
    else if (k === 'contrabaixos') { const v = new T.Mesh(new (T.BoxGeometry)(0.28, 1.25, 0.6), mad); v.position.set(0.4, 0.8, 0.1); h.g.add(v); }
    else if (k === 'flautas') { const v = new T.Mesh(new (T.CylinderGeometry)(0.012, 0.012, 0.6, 6), new T.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.9, roughness: 0.2 })); v.rotation.x = Math.PI / 2; v.position.set(0.13, 0.12, -0.15); J.cabeca.add(v); }
    else if (k === 'trompas') { const v = new T.Mesh(new (T.TorusGeometry)(0.16, 0.025, 6, 16), ouro); v.position.set(0.15, 0.25, 0.05); J.tronco.add(v); }
    else if (k === 'timpanos') { [-0.45, 0.45].forEach((dz) => { const v = new T.Mesh(new (T.SphereGeometry)(0.38, 14, 8, 0, TAU, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0xb87333, metalness: 0.8, roughness: 0.3 })); v.rotation.x = Math.PI; v.position.set(0.55, 0.85, dz); h.g.add(v); }); }
  }
  function gesto(R, ai) { (R.atores || []).forEach((a) => { if (a.poseFixa) return; if (a.i === ai) { a.H.tocar(Math.random() < 0.5 ? 'apontar' : 'acenar', 0.25); a.falando = 2.5; } else if (!a.andando) a.H.tocar('parado', 0.4); }); }
  function reposicionar(R) { const P = R.L.palco; (R.atores || []).forEach((a, i) => { if (a.poseFixa) return; a.alvo = { x: P.x + (Math.random() - 0.5) * P.w * 0.8, z: P.z + (Math.random() - 0.5) * P.d * 0.6 }; a.andando = true; a.H.tocar('andar', 0.3); void i; }); }
  function animarRobos(R, dt) {
    (R.atores || []).forEach((a) => { const g = a.H.g; if (!a.poseFixa) a.H.mixer.update(dt); if (a.andando) { const dx = a.alvo.x - g.position.x, dz = a.alvo.z - g.position.z, d = Math.hypot(dx, dz); if (d < 0.08) { a.andando = false; a.H.tocar('parado', 0.3); g.rotation.y = -Math.PI / 2; } else { const v = Math.min(d, dt * 1.1); g.position.x += dx / d * v; g.position.z += dz / d * v; g.rotation.y = Math.atan2(-dz, dx); } } if (a.falando > 0) { a.falando -= dt; if (a.falando <= 0) a.H.tocar('parado', 0.4); } });
    const S = R.show; if (!S || !R.musicos || !R.musicos.length) return; const ativos = S.ativos || {}, bt = S.beatAtual || 0, tocando = S.fase === 'musica' && S.arr;
    R.musicos.forEach((m) => { const J = m.H.juntas; m.fase = (m.fase || 0) + dt * 6;
      if (m.naipe === 'maestro') { const ph = tocando ? bt * Math.PI : _tq; J.ombroD.rotation.z = 1.25 + 0.35 * Math.sin(ph); J.ombroD.rotation.x = -0.3 + 0.25 * Math.cos(ph * 2); J.cotoveloD.rotation.z = 0.5; J.ombroE.rotation.z = 1.05 + (tocando ? 0.25 * Math.sin(ph + Math.PI) : 0); J.cotoveloE.rotation.z = 0.6; return; }
      const on = tocando && ativos[m.naipe];
      if (/violinos|violas/.test(m.naipe)) { J.ombroE.rotation.z = 1.3; J.ombroE.rotation.x = -0.6; J.cotoveloE.rotation.z = 1.2; J.ombroD.rotation.z = 0.9 + (on ? 0.35 * Math.sin(m.fase) : 0); J.cotoveloD.rotation.z = 1.0 + (on ? 0.3 * Math.sin(m.fase) : 0); }
      else if (/violoncelos|contrabaixos/.test(m.naipe)) { J.ombroE.rotation.z = 0.9; J.cotoveloE.rotation.z = 0.9; J.ombroD.rotation.z = 0.6 + (on ? 0.3 * Math.sin(m.fase * 0.7) : 0); J.ombroD.rotation.x = on ? 0.25 * Math.sin(m.fase * 0.7) : 0; J.cotoveloD.rotation.z = 0.8; }
      else if (m.naipe === 'flautas' || m.naipe === 'trompas') { J.ombroE.rotation.z = 1.2; J.ombroD.rotation.z = 1.2; J.cotoveloE.rotation.z = 1.5; J.cotoveloD.rotation.z = 1.5; J.cabeca.rotation.z = on ? 0.05 * Math.sin(m.fase) : 0; }
      else if (m.naipe === 'timpanos') { const b = on ? Math.abs(Math.sin(m.fase * 1.5)) : 0; J.ombroD.rotation.z = 0.8 + 0.4 * b; J.ombroE.rotation.z = 0.8 + 0.4 * (on ? Math.abs(Math.cos(m.fase * 1.5)) : 0); J.cotoveloD.rotation.z = 0.6; J.cotoveloE.rotation.z = 0.6; }
    });
  }

  /* ═════════════════════════════ ESTRUTURAS (colisão e pisos) ═════════════════════════════ */
  function estruturas(o) {
    const L = LAY(o.tipo), out = { paredes: [], blocos: [], lajes: [], rampas: [], aneis: [], cilindros: [], setores: [] };
    if (L.fam === 'italiano') {
      const W = L.W, D = L.D, Hf = L.Hf, pw = (x0, z0, x1, z1, h) => out.paredes.push([x0, z0, x1, z1, 0, h, 0.7]);
      pw(-W / 2, D / 2, -7.5, D / 2, Hf); pw(7.5, D / 2, W / 2, D / 2, Hf); [-1, 1].forEach((s) => { pw(s * W / 2, D / 2, s * W / 2, L.zp, Hf); pw(s * L.Wt / 2, L.zp, s * L.Wt / 2, L.zsb, L.torreH); pw(s * L.Wb / 2, L.zsb, s * L.Wb / 2, -D / 2, Hf * 0.72); pw(s * W / 2, L.zp, s * L.Wt / 2, L.zp, Hf); pw(s * L.Wt / 2, L.zsb, s * L.Wb / 2, L.zsb, Hf); }); pw(-L.Wb / 2, -D / 2, L.Wb / 2, -D / 2, Hf * 0.72);
      out.rampas.push({ x: 0, z: D / 2 + 1.3, w: W * 0.72, d: 2.6, y0: 0, y1: L.yP, eixo: 'z', sobe: -1 });
      out.lajes.push({ x: 0, z: (L.zF0 + D / 2) / 2, w: W, d: D / 2 - L.zF0, y: Hf }, { x: 0, z: (L.zp + L.zF0) / 2, w: W, d: L.zF0 - L.zp, y: Hf - 2 }, { x: 0, z: (L.zsb + L.zp) / 2, w: L.Wt, d: L.zp - L.zsb, y: L.torreH }, { x: 0, z: (-D / 2 + L.zsb) / 2, w: L.Wb, d: L.zsb + D / 2, y: Hf * 0.72 });
      if (L.domo) out.cupulas = [{ x: 0, z: L.zac, r: L.domo.r, y0: Hf - 2 + 2.2 - L.domo.r + L.domo.h * 0 }].map((q) => Object.assign(q, { r: L.domo.r * 0.95, y0: Hf + 0.2 - L.domo.r * 0.95 + L.domo.h }));
    } else if (L.fam === 'elisabetano') { out.aneis.push({ x: 0, z: 0, r: 15.2, t: 0.4, y0: 0, y1: 9.5, vao: { a: Math.PI / 20, l: 4 } }); out.blocos.push({ x: 0, z: -6.5, w: 11.5, d: 8.5, y0: 0, y1: 1.5 }, { x: 0, z: -11.2, w: 14, d: 1.2, y0: 0, y1: 9 }); [3.2, 6.2].forEach((y) => out.setores.push({ x: 0, z: 0, r0: 11.6, r1: 15.1, y0: y + 0.1, y1: y + 0.1, a0: -Math.PI, a1: Math.PI })); }
    else if (L.fam === 'arena') { const W = L.W, D = L.D; [[-W / 2, -D / 2, W / 2, -D / 2], [-W / 2, -D / 2, -W / 2, D / 2], [W / 2, -D / 2, W / 2, D / 2]].forEach(([a, b, c2, d]) => out.paredes.push([a, b, c2, d, 0, L.H, 0.4])); out.paredes.push([-W / 2, D / 2, -2, D / 2, 0, 4.5, 0.2], [2, D / 2, W / 2, D / 2, 0, 4.5, 0.2]); out.blocos.push({ x: 0, z: -2, w: 9, d: 9, y0: 0, y1: 0.6 }); out.lajes.push({ x: 0, z: 0, w: W, d: D, y: L.H }); out.rampas.push({ x: 0, z: -2 + 9.8, w: 16, d: 7.6, y0: 0.45, y1: 3.6, eixo: 'z', sobe: 1 }, { x: 0, z: -2 - 9.8, w: 16, d: 7.6, y0: 0.45, y1: 3.6, eixo: 'z', sobe: -1 }, { x: 9.8, z: -2, w: 7.6, d: 16, y0: 0.45, y1: 3.6, eixo: 'x', sobe: 1 }, { x: -9.8, z: -2, w: 7.6, d: 16, y0: 0.45, y1: 3.6, eixo: 'x', sobe: -1 }); }
    else if (L.fam === 'blackbox') { const W = L.W, D = L.D; [[-W / 2, -D / 2, W / 2, -D / 2], [-W / 2, -D / 2, -W / 2, D / 2], [W / 2, -D / 2, W / 2, D / 2]].forEach(([a, b, c2, d]) => out.paredes.push([a, b, c2, d, 0, L.H, 0.4])); out.paredes.push([-W / 2, D / 2, -1.4, D / 2, 0, L.H, 0.4], [1.4, D / 2, W / 2, D / 2, 0, L.H, 0.4]); out.rampas.push({ x: 0, z: 5.7, w: 14, d: 6.3, y0: 0.42, y1: 2.52, eixo: 'z', sobe: 1 }); out.lajes.push({ x: 0, z: 0, w: W, d: D, y: L.H }); }
    else { out.setores.push({ x: 0, z: 0, r0: 9.5, r1: 30, y0: 0.2, y1: 22 * 0.42, a0: -Math.PI / 2 - 0.15, a1: Math.PI / 2 + 0.15 }); out.blocos.push({ x: 0, z: -13, w: 20, d: 5, y0: 0, y1: 1.4 }, { x: 0, z: -16.8, w: 26, d: 2.5, y0: 0, y1: 8 }); }
    return out;
  }
  if (window.Estruturas) Estruturas.registrar((o) => !!TIPOS[o.tipo], estruturas);   /* [379ª] era /^(teatro|opera)-/ e pegava também a Ópera de Sydney (366ª), que não é deste arquivo: dava erro a cada conferência de colisão */

  /* ═════════════════════════════ REGISTRO, PAINEL E TECLA E ═════════════════════════════ */
  function painel(obj) {
    const R = RT.get(obj.id), S = R && R.show, sem = semana();
    return '<div class="map-panel-section teatroPainel"><div class="map-panel-section-title">🎭 Programação</div>' + (S ? '<div style="font-size:12px;margin-bottom:4px">▶ Em cena: <b>' + esc(S.titulo) + '</b> (' + esc(S.fase) + ')</div>' : '') + '<div style="font-size:12px;max-height:140px;overflow:auto">' + sem.map((e) => '<div>' + esc(e.rotulo) + ' 20h — <b>' + esc(e.titulo) + '</b>' + (e.autor ? ' <span style="opacity:.7">(' + esc(e.autor) + ')</span>' : '') + '</div>').join('') + '</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><select data-escolha class="input" style="font-size:12px" title="Peça a encenar agora (a programação diária continua igual)"><option value="">Peça do dia</option>' + PECAS.map((p) => '<option value="' + p.id + '">' + esc(p.titulo) + '</option>').join('') + '</select><button type="button" class="btn btn-primary btn-sm" data-peca>🎭 Peça agora</button><button type="button" class="btn btn-sm" data-concerto>🎻 Concerto agora</button><button type="button" class="btn btn-sm" data-parar>⏹ Encerrar</button><button type="button" class="btn btn-sm" data-luz>💡 Luzes da plateia</button></div></div>';
  }
  function wire(panel, obj) { const q = (s) => panel.querySelector('.teatroPainel ' + s); if (!q('[data-peca]')) return; q('[data-peca]').onclick = () => { const a = agora(), esc2 = q('[data-escolha]'); iniciar(obj.id, 'peca', (esc2 && esc2.value) || PECAS[a.dia % PECAS.length].id); }; q('[data-concerto]').onclick = () => iniciar(obj.id, 'concerto', null, CONCERTOS[Math.floor(agora().dia / 7) % CONCERTOS.length]); q('[data-parar]').onclick = () => { const R = RT.get(obj.id); if (R) encerrarShow(R, true); }; q('[data-luz]').onclick = () => { const R = RT.get(obj.id); if (R) R.dimAlvo = R.dimAlvo > 0.5 ? 0 : 1; }; }
  const C = window.ObjCategorias; if (C && C.CATEGORIAS && !C.CATEGORIAS.some((x) => x.id === 'cultura')) { const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cultura', label: 'Cultura e música (piano, teatro, ópera)', cor: '#be123c', icone: '🎭' }); }
  Object.keys(TIPOS).forEach((tipo) => {
    const t = TIPOS[tipo], L = LAY(tipo), alt = L.fam === 'italiano' ? L.torreH + 10 : t.H;
    const build = (P, c) => { ({ italiano: exteriorItaliano, elisabetano: exteriorElisabetano, arena: exteriorArena, blackbox: exteriorBlackBox, anfiteatro: exteriorAnfiteatro })[L.fam](P, c, L); };
    OD.registrar(tipo, { rotulo: t.rot, padrao: 'padrao', modelos: { padrao: { rotulo: t.rot + ' — ' + t.W + ' × ' + t.D + ' m', w: t.W, d: t.D + (L.fam === 'italiano' ? 3 : 0), h: alt, build, depois } }, painelExtra: painel, wireExtra: wire, naoApoio: true, semEmpilhar: true });
    if (C && C.definir) C.definir(tipo, 'cultura');
  });
  function registrarE() { const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true; I.registrar({ id: 'teatro', prioridade: 12, alvo(m) { if (!m.obj || !/^(teatro|opera)-/.test(m.obj.tipo)) return null; const R = RT.get(m.obj.id); return { rotulo: R && R.show ? 'encerrar o espetáculo' : 'começar o espetáculo do dia', executar: () => { const R2 = RT.get(m.obj.id); if (R2 && R2.show) encerrarShow(R2, true); else { const a = agora(), e = eventoDoDia(a.dia, a.sem); iniciar(m.obj.id, e.tipo, e.peca, e.obras); } } }; } }); }
  /* [236ª] Pedido: "deve ser possível iniciar a peça em qualquer parte do espaço interno; atualmente só em alguns pontos". Causa: a tecla E só
     achava o teatro quando a mira batia numa malha clicável dele (casca/fachada, poucas partes do interior). Agora, sem outro alvo na mira,
     estando DENTRO de um teatro com o interior montado (foyer, plateia, camarotes, palco, coxias, banheiros), E começa/encerra o espetáculo. */
  function teatroEmVolta(view) {
    const cam = view && view._camera; if (!cam) return null; let melhor = null;
    RT.forEach((R) => { if (!R.int || !R.g.parent) return; const p = camLocal(R, cam); const den = R.L.fam === 'italiano' ? dentro(R, p, 0.5) : Math.hypot(p.x, p.z) < Math.max(R.L.W, R.L.D) * 0.75; if (den && (!melhor || R.naSala)) melhor = R; });
    return melhor;
  }
  function registrarE2() {
    const I = window.Interacao; if (!I || !I.resolver || registrarE2.feito) return; registrarE2.feito = true;
    const res0 = I.resolver;
    I.resolver = function (view) {
      const r = res0.call(this, view); if (r) return r; const R = teatroEmVolta(view); if (!R) return null;
      return { id: 'teatro-dentro', m: null, rotulo: R.show ? 'encerrar o espetáculo' : 'começar o espetáculo do dia', executar: () => { if (R.show) encerrarShow(R, true); else { const a = agora(), e = eventoDoDia(a.dia, a.sem); iniciar(R.id, e.tipo, e.peca, e.obras); } } };
    };
  }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);
  registrarE2(); document.addEventListener('DOMContentLoaded', registrarE2); setTimeout(registrarE2, 1600);

  const ENG = window.MetropolisTheaterAndOperaEngine = { velocidade: 1, teatroEmVolta, RT, TIPOS, PECAS, OBRAS, CONCERTOS, layout: LAY, proximo, semana, eventoDoDia, iniciar, encerrar: (id) => { const R = RT.get(id); if (R) encerrarShow(R, true); }, arranjo, Som, estruturas, ganchos: GANCHOS, legenda, aplicarCena, luzAto: (R) => luzAto(R) };
})();
