/* =====================================================================================================================
 * js/objetos/od-paixao-cristo.js — [235ª rodada, 12/10/2026] "A PAIXÃO DE CRISTO" NO TEATRO (window.ChristPassionTheaterEngine).
 *
 * Pedido: "deve haver também a história de Jesus (A paixão de Cristo) dentre as peças teatrais" + prompt "A Paixão de Cristo"
 * (ChristPassionTheaterEngine): 8 atos encenados pelos robôs atores, com a linguagem visual crua da direção de Mel Gibson (2004).
 *
 * A peça entra no repertório do teatro (MetropolisTheaterAndOperaEngine.PECAS — programação diária às 20h e "Peça agora") e a encenação
 * própria roda pelos GANCHOS do teatro (od-teatro.js): robos (elenco montado), ato (troca de ato), fala (cada fala), quadro (cada quadro),
 * fim (encerrou ou a câmera saiu do teatro — tudo o que esta peça criou é descartado com .dispose()).
 *  ATO I    Deserto: refletores amarelos áridos e fortes; Jesus no centro, cansado do jejum (postura curvada, passos lentos); o Tentador (figurino
 *           escuro) se aproxima a cada proposta e é repelido na última resposta.
 *  ATO II   Galileia: oito figurantes (o Povo) entram; Jesus caminha entre eles e diz bem-aventuranças e parábolas LIDAS DO ACERVO (livro
 *           "Os Evangelhos" do LibraryCatalog, IndexedDB — paráfrases com referência; as traduções ARC/NTLH são protegidas por direito autoral,
 *           por isso o app não as reproduz); o Povo vira para ele e reage (olhar/acenar).
 *  ATO III  Templo: fariseus de trajes rígidos fecham um semicírculo em volta de Jesus; luz vermelha com sombras marcadas (estética
 *           Caravaggio); falas mais rápidas.
 *  ATO IV   Cenáculo: mesa comprida e bancos; discípulos sentados; Judas se levanta de repente, sai pela lateral e desce ao porão (sai de cena
 *           abaixo do palco) — dispara o evento 'paixao:judas' com a hora do relógio da maquete e uma transição cronometrada.
 *  ATO V    Getsêmani: a mesa sai; azul-escuro noturno; Jesus ajoelha e ora; guardas entram com tochas (2 luzes pontuais fracas e
 *           tremulantes); após o beijo de Judas, a captura (os guardas o levam).
 *  ATO VI   Pretório: diálogo com Pilatos; um soldado açoita Jesus (8 golpes): a cada golpe a textura de sangue/cortes (CanvasTexture) e o
 *           normalMap gerado dela (relevo dos cortes) avançam nos materiais PBR da pele/túnica do robô.
 *  ATO VII  Gólgota: a cruz sobe do chão (interpolação com curva suave — o app não usa Tween.js, mesma curva ease-in-out), Jesus é fixado
 *           de braços abertos; a sala silencia e só resta o vento de tempestade (ruído filtrado, espacial, na acústica da sala) e as sete
 *           palavras; na última, apagão de 3 quadros no palco.
 *  ATO VIII Sepulcro: luz branca intensa explode da entrada da tumba (shader aditivo animado); Jesus volta com túnica branca brilhante e faz a
 *           promessa do retorno; no fim, os portões de vidro do teatro se abrem e caem confetes (THREE.Points).
 * Cartazes do teatro (SloganTextureManager): quando a próxima atração é esta peça, o cartaz traz o elenco robô e o resumo da direção.
 * Progresso (ato atual, concluída) gravado no objeto (mapa no IndexedDB): "Retomar do ato N" no painel do teatro.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ENG = window.MetropolisTheaterAndOperaEngine; if (!ENG || !ENG.ganchos) return;
  const TAU = Math.PI * 2, ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const J = 0, TENT = 1, PEDRO = 2, JOAO = 3, JUDAS = 4, CAIFAS = 5, PILATOS = 6, MARIA = 7;
  const PECA = { id: 'paixao', titulo: 'A Paixão de Cristo', autor: 'Evangelhos — adaptação livre (direção inspirada em Mel Gibson, 2004)', encenacao: 'paixao',
    elenco: [['Jesus', 0xd9c7a3, 1.0], ['O Tentador', 0x0b0b0b, 0.55], ['Pedro', 0x7c4a1e, 0.85], ['João', 0x9a6b3f, 1.15], ['Judas', 0x4a3b1f, 0.9], ['Caifás', 0x5b1a1a, 0.7], ['Pôncio Pilatos', 0xd4d4d4, 0.8], ['Maria', 0x1e3a8a, 1.3]],
    atos: [
      { nome: 'Ato I — A tentação no deserto', cen: 'deserto', luz: 0xffc35a, int: 1.35, falas: [] },
      { nome: 'Ato II — Os ensinamentos e as parábolas', cen: 'galileia', luz: 0xffe7b0, int: 1.05, falas: [] },
      { nome: 'Ato III — O confronto com os fariseus no Templo', cen: 'templo', luz: 0xc0261a, int: 1.15, ritmo: 1.18, falas: [[CAIFAS, 'Com que autoridade fazes estas coisas? Quem te deu esse direito?'], [J, 'O batismo de João vinha do céu ou dos homens? Respondei, e eu vos direi. (Mc 11,30)'], [CAIFAS, 'Não sabemos.'], [J, 'Então também eu não vos digo com que autoridade faço estas coisas.'], [CAIFAS, 'Dize-nos: é lícito pagar imposto a César, ou não?'], [J, 'Mostrai-me a moeda. De quem é esta imagem? Dai a César o que é de César, e a Deus o que é de Deus. (Mt 22,21)'], [CAIFAS, 'Este homem blasfema. É melhor que um só morra pelo povo do que a nação inteira pereça. (Jo 11,50)']] },
      { nome: 'Ato IV — A Última Ceia e a traição de Judas', cen: 'cenaculo', luz: 0xffad5c, int: 0.95, falas: [[J, 'Desejei muito comer esta Páscoa convosco.'], [J, 'Tomai e comei: isto é o meu corpo, entregue por vós. (Lc 22,19)'], [J, 'Este cálice é a nova aliança no meu sangue. (Lc 22,20)'], [J, 'Em verdade vos digo: um de vós vai me entregar. (Mt 26,21)'], [JOAO, 'Senhor, quem é?'], [J, 'O que tens a fazer, faze-o depressa. (Jo 13,27)'], [PEDRO, 'Ainda que todos te abandonem, eu jamais te abandonarei!'], [J, 'Pedro, antes que o galo cante, três vezes me negarás. (Mt 26,34)']] },
      { nome: 'Ato V — A agonia no Getsêmani e a prisão', cen: 'getsemani', luz: 0x24407e, int: 0.55, falas: [[J, 'A minha alma está triste até a morte. Ficai aqui e vigiai comigo. (Mt 26,38)'], [J, 'Pai, se é possível, afasta de mim este cálice. Contudo, não seja como eu quero, mas como tu queres. (Mt 26,39)'], [J, 'Não pudestes vigiar nem uma hora comigo? (Mt 26,40)'], [JUDAS, 'Salve, Mestre!'], [J, 'Judas, com um beijo entregas o Filho do Homem? (Lc 22,48)'], [PEDRO, 'Senhor, ferimos com a espada?'], [J, 'Guarda a tua espada: quem usa a espada, pela espada morrerá. (Mt 26,52)']] },
      { nome: 'Ato VI — O julgamento e o flagelo', cen: 'pretorio', luz: 0xd9c49a, int: 1.0, falas: [[PILATOS, 'És tu o rei dos judeus?'], [J, 'O meu reino não é deste mundo. (Jo 18,36)'], [PILATOS, 'E o que é a verdade? (Jo 18,38)'], [PILATOS, 'Não encontro nele culpa alguma. Vou castigá-lo e depois soltá-lo.'], [MARIA, 'Meu filho…'], [PILATOS, 'Lavo as minhas mãos do sangue deste homem. (Mt 27,24)']] },
      { nome: 'Ato VII — A crucificação e as palavras na cruz', cen: 'golgota', luz: 0x8692a6, int: 0.7, falas: [[J, 'Pai, perdoa-lhes, porque não sabem o que fazem. (Lc 23,34)'], [J, 'Em verdade te digo: hoje mesmo estarás comigo no paraíso. (Lc 23,43)'], [J, 'Mulher, eis aí o teu filho. Filho, eis aí a tua mãe. (Jo 19,26-27)'], [J, 'Meu Deus, meu Deus, por que me abandonaste? (Mt 27,46)'], [J, 'Tenho sede. (Jo 19,28)'], [J, 'Está consumado. (Jo 19,30)'], [J, 'Pai, nas tuas mãos entrego o meu espírito. (Lc 23,46)']] },
      { nome: 'Ato VIII — A ressurreição e a promessa do retorno', cen: 'sepulcro', luz: 0xfff6e2, int: 1.6, falas: [[MARIA, 'Levaram o meu Senhor, e não sei onde o puseram. (Jo 20,13)'], [J, 'Maria!'], [MARIA, 'Mestre!'], [J, 'Não temais. A paz esteja convosco. (Jo 20,19)'], [J, 'Eis que estou convosco todos os dias, até o fim dos tempos. (Mt 28,20)'], [J, 'Voltarei e vos levarei comigo, para que onde eu estiver estejais vós também. (Jo 14,3)']] },
    ] };
  /** falas fixas de reserva (as do acervo substituem estas quando o livro é lido do IndexedDB) */
  const FALAS_RESERVA = {
    deserto: ['Se és o Filho de Deus, manda que estas pedras virem pão.', 'Está escrito: ninguém vive só de pão, mas de toda palavra que sai da boca de Deus. (Mt 4,4)', 'Atira-te daqui de cima: os anjos te segurarão nas mãos.', 'Também está escrito: não porás à prova o Senhor teu Deus. (Mt 4,7)', 'Tudo isto te darei, se te prostrares e me adorares.', 'Vai-te embora! Ao Senhor teu Deus adorarás, e só a ele servirás. (Mt 4,10)'],
    parabolas: ['Felizes os humildes de espírito, porque deles é o Reino dos Céus. (Mt 5,3)', 'Amai os vossos inimigos e orai pelos que vos perseguem. (Mt 5,44)'],
  };
  function montarFalas(f) {
    PECA.atos[0].falas = f.deserto.map((t, i) => [i % 2 ? J : TENT, t]);
    PECA.atos[1].falas = f.parabolas.map((t) => [J, t]); PECA.atos[1].falas.splice(Math.min(3, PECA.atos[1].falas.length), 0, [PEDRO, 'Mestre, quantas vezes devo perdoar meu irmão? Até sete vezes?'], [J, 'Não te digo até sete, mas até setenta vezes sete. (Mt 18,22)']);
  }
  montarFalas(FALAS_RESERVA);
  /** as falas do deserto e das parábolas são lidas do livro "Os Evangelhos" do acervo (IndexedDB, LibraryCatalog — carregado depois deste arquivo) */
  function carregarFalas() {
    if (PECA.falasDoAcervo || carregarFalas._p || !window.LibraryCatalog || !LibraryCatalog.ler) return carregarFalas._p || null;
    carregarFalas._p = Promise.resolve(LibraryCatalog.semear ? LibraryCatalog.semear() : 0).then(() => LibraryCatalog.ler('evangelhos')).then((l) => { if (l && l.falas && l.falas.deserto && l.falas.parabolas) { montarFalas(l.falas); PECA.falasDoAcervo = true; } }).catch(() => {}).finally(() => { if (!PECA.falasDoAcervo) carregarFalas._p = null; });
    return carregarFalas._p;
  }
  carregarFalas(); document.addEventListener('DOMContentLoaded', carregarFalas); setTimeout(carregarFalas, 1500);
  if (!ENG.PECAS.some((p) => p.id === PECA.id)) ENG.PECAS.push(PECA);
  /** quem está em cena em cada ato (índices do elenco) */
  const PRESENCA = [[J, TENT], [J, PEDRO, JOAO], [J, CAIFAS], [J, PEDRO, JOAO, JUDAS], [J, PEDRO, JUDAS], [J, PILATOS, MARIA], [J, MARIA, JOAO], [J, MARIA]];

  /* ═════════════ SloganTextureManager — cartaz com elenco e direção ═════════════ */
  const SloganTextureManager = window.SloganTextureManager || {
    /** desenha um cartaz/panfleto: { titulo, subtitulo, linhas[], nota[], quando, cores } */
    desenhar(cv, o) {
      const g = cv.getContext('2d'), W = cv.width, H = cv.height, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, o.c0 || '#1c0a05'); gr.addColorStop(1, o.c1 || '#000'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#b8860b'; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18);
      if (o.icone) o.icone(g, W, H);
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'bold 34px Georgia, serif'; g.fillText(o.titulo, W / 2, H * 0.47);
      g.font = 'italic 15px Georgia, serif'; g.fillStyle = '#fcd34d'; g.fillText(o.subtitulo || '', W / 2, H * 0.47 + 24);
      g.font = '13px system-ui, sans-serif'; g.fillStyle = '#f5f5f4'; let y = H * 0.47 + 52; (o.linhas || []).forEach((l) => { g.fillText(l, W / 2, y); y += 17; });
      g.font = 'italic 12px Georgia, serif'; g.fillStyle = '#d6d3d1'; y += 6; (o.nota || []).forEach((l) => { g.fillText(l, W / 2, y); y += 15; });
      g.font = 'bold 22px system-ui, sans-serif'; g.fillStyle = '#fff'; g.fillText((o.quando || '').toUpperCase(), W / 2, H - 46); g.font = '13px system-ui'; g.fillStyle = '#fca5a5'; g.fillText('Elenco robô · classificação 14 anos (violência)', W / 2, H - 22);
    },
  };
  window.SloganTextureManager = SloganTextureManager;
  const NOTA_DIRECAO = ['Direção à maneira de Mel Gibson (2004): realismo cru,', 'luz de Caravaggio, sofrimento sem atenuação', 'e a ressurreição como resposta final.'];

  /* ═════════════ cenários (pano de fundo) ═════════════ */
  function cenario(cv, tipo) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, grad = (cs) => { const gr = g.createLinearGradient(0, 0, 0, H); cs.forEach((c, i) => gr.addColorStop(i / (cs.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
    const morro = (cor, y0, amp, f) => { g.fillStyle = cor; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 40; i++) g.lineTo(W * i / 40, H * (y0 - amp * Math.sin(i * f) * Math.sin(i * 0.37))); g.lineTo(W, H); g.fill(); };
    if (tipo === 'deserto') { grad(['#f6c66a', '#e9a440', '#c2793a']); g.fillStyle = '#fff4c2'; g.beginPath(); g.arc(W * 0.72, H * 0.2, 46, 0, TAU); g.fill(); morro('#b96b2e', 0.62, 0.1, 0.5); morro('#9c5524', 0.78, 0.06, 0.9); g.fillStyle = '#5b3416'; [[0.18, 0.7], [0.4, 0.74], [0.83, 0.72]].forEach(([x, y]) => { g.beginPath(); g.ellipse(W * x, H * y, 30, 14, 0, 0, TAU); g.fill(); }); return true; }
    if (tipo === 'galileia') { grad(['#9ad0f5', '#d7ecf7', '#7fb37a']); g.fillStyle = '#3b82b6'; g.fillRect(0, H * 0.48, W, H * 0.16); morro('#5e8d4e', 0.5, 0.08, 0.35); g.fillStyle = '#4d7c3a'; g.fillRect(0, H * 0.64, W, H * 0.36); g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(W * 0.6, H * 0.52); g.lineTo(W * 0.66, H * 0.4); g.lineTo(W * 0.66, H * 0.55); g.fill(); g.fillStyle = '#6b4423'; g.fillRect(W * 0.57, H * 0.55, W * 0.12, 8); return true; }
    if (tipo === 'templo') { grad(['#2a0606', '#120202']); g.fillStyle = '#3d2010'; for (let i = 0; i < 7; i++) { const x = W * (0.07 + i * 0.145); g.fillRect(x, H * 0.12, 34, H * 0.78); g.fillStyle = 'rgba(255,90,40,.18)'; g.fillRect(x + 34, H * 0.12, 18, H * 0.78); g.fillStyle = '#3d2010'; } g.fillStyle = '#5a3418'; g.fillRect(0, H * 0.08, W, H * 0.06); g.fillStyle = '#d4af37'; g.beginPath(); for (let k = 0; k < 7; k++) { const x = W * 0.5 + (k - 3) * 18; g.moveTo(x, H * 0.62); g.lineTo(x, H * 0.5); } g.strokeStyle = '#d4af37'; g.lineWidth = 4; g.stroke(); g.fillRect(W * 0.5 - 4, H * 0.62, 8, 60); return true; }
    if (tipo === 'cenaculo') { grad(['#3b1d0a', '#1a0d04']); g.fillStyle = '#5c3a1c'; [0.2, 0.5, 0.8].forEach((x) => { g.beginPath(); g.moveTo(W * x - 60, H * 0.62); g.lineTo(W * x - 60, H * 0.3); g.arc(W * x, H * 0.3, 60, Math.PI, 0); g.lineTo(W * x + 60, H * 0.62); g.fill(); g.fillStyle = '#1e3a5f'; g.fillRect(W * x - 40, H * 0.32, 80, H * 0.26); g.fillStyle = '#5c3a1c'; }); g.fillStyle = '#ffb347'; [0.35, 0.65].forEach((x) => { g.beginPath(); g.arc(W * x, H * 0.4, 9, 0, TAU); g.fill(); }); return true; }
    if (tipo === 'getsemani') { grad(['#050a1e', '#0b1838', '#0a1a10']); g.fillStyle = '#fff'; for (let i = 0; i < 140; i++) g.fillRect(Math.random() * W, Math.random() * H * 0.5, 2, 2); g.fillStyle = '#e6edf7'; g.beginPath(); g.arc(W * 0.2, H * 0.17, 34, 0, TAU); g.fill(); g.fillStyle = '#0d1f14'; for (let i = 0; i < 6; i++) { const x = W * (0.1 + i * 0.17); g.fillRect(x - 6, H * 0.45, 12, H * 0.4); g.beginPath(); g.ellipse(x, H * 0.42, 60, 38, 0, 0, TAU); g.fill(); } g.fillStyle = '#26303a'; g.beginPath(); g.ellipse(W * 0.5, H * 0.86, 80, 26, 0, 0, TAU); g.fill(); return true; }
    if (tipo === 'pretorio') { grad(['#cdb68a', '#8a7350']); g.fillStyle = '#efe6d2'; for (let i = 0; i < 6; i++) { g.fillRect(W * (0.1 + i * 0.16), H * 0.15, 30, H * 0.7); } g.fillStyle = '#b39b6e'; g.fillRect(0, H * 0.1, W, H * 0.07); g.fillStyle = '#7f1d1d'; g.fillRect(W * 0.46, H * 0.2, W * 0.08, H * 0.35); g.fillStyle = '#d4af37'; g.beginPath(); g.arc(W * 0.5, H * 0.26, 16, 0, TAU); g.fill(); g.fillStyle = '#5b4a33'; g.fillRect(W * 0.49, H * 0.6, W * 0.02, H * 0.25); return true; }
    if (tipo === 'golgota') { grad(['#1d2330', '#3a3f4a', '#5b4d3c']); g.strokeStyle = 'rgba(230,230,255,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.15, 0); g.lineTo(W * 0.12, H * 0.15); g.lineTo(W * 0.17, H * 0.2); g.lineTo(W * 0.1, H * 0.38); g.stroke(); g.fillStyle = '#2b241d'; g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(W * 0.5, H * 0.35, W, H); g.fill(); g.fillStyle = '#1a1612'; [0.3, 0.7].forEach((x) => { g.fillRect(W * x - 4, H * 0.42, 8, H * 0.3); g.fillRect(W * x - 26, H * 0.5, 52, 7); }); return true; }
    if (tipo === 'sepulcro') { grad(['#2b2620', '#0e0c0a']); g.fillStyle = '#4a4238'; g.beginPath(); g.ellipse(W * 0.5, H * 0.95, W * 0.48, H * 0.75, 0, Math.PI, 0); g.fill(); g.fillStyle = '#0a0806'; g.beginPath(); g.moveTo(W * 0.42, H); g.lineTo(W * 0.42, H * 0.55); g.arc(W * 0.5, H * 0.55, W * 0.08, Math.PI, 0); g.lineTo(W * 0.58, H); g.fill(); g.fillStyle = '#6b6156'; g.beginPath(); g.arc(W * 0.72, H * 0.78, W * 0.09, 0, TAU); g.fill(); return true; }
    return false;
  }
  function cartaz(cv, ev) {
    if (ev.peca !== 'paixao') return false;
    SloganTextureManager.desenhar(cv, { titulo: 'A Paixão de Cristo', subtitulo: '8 atos · dos Evangelhos', quando: ev.quando,
      linhas: ['Elenco robô: ' + PECA.elenco.slice(0, 4).map((e) => e[0]).join(', ') + ',', PECA.elenco.slice(4).map((e) => e[0]).join(', ') + ' + o Povo, fariseus,', 'discípulos, guardas e soldados'], nota: NOTA_DIRECAO,
      icone: (g, W, H) => { g.save(); const cx = W / 2, cy = H * 0.24; const gl = g.createRadialGradient(cx, cy, 6, cx, cy, 120); gl.addColorStop(0, 'rgba(255,240,200,.95)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(cx - 130, cy - 130, 260, 260); g.fillStyle = '#2a1608'; g.fillRect(cx - 9, cy - 82, 18, 170); g.fillRect(cx - 58, cy - 46, 116, 16); g.restore(); } });
    return true;
  }

  /* ═════════════ utilidades de cena ═════════════ */
  const ativo = (R) => R && R.show && R.show.peca && R.show.peca.encenacao === 'paixao';
  function PX(R) { if (!R.paixao) R.paixao = { figs: [], props: [], luzes: [], mats: [], geos: [], tx: [], golpes: 0, ato: -1 }; return R.paixao; }
  function ator(R, i) { return (R.atores || []).find((a) => a.i === i); }
  function largar(R, obj) { const X = PX(R); obj.traverse && obj.traverse((m) => { if (m.geometry && X.geos.indexOf(m.geometry) < 0) X.geos.push(m.geometry); if (m.material) [].concat(m.material).forEach((mt) => { if (X.mats.indexOf(mt) < 0) X.mats.push(mt); }); }); }
  function prop(R, obj) { R.int.robos.add(obj); PX(R).props.push(obj); largar(R, obj); return obj; }
  function figurante(R, cor, x, z, ry, manto) {
    const H = window.Humanoide; if (!H || !R.int) return null; const T = R.T, h = H.criar(T, { papel: 'artista', cor });
    h.g.position.set(x, R.L.palco.y, z); h.g.rotation.y = ry || -Math.PI / 2; h.g.userData.roboHumanoide = true; R.int.robos.add(h.g);
    const cap = new T.Mesh(new T.CylinderGeometry(manto ? 0.26 : 0.2, manto ? 0.5 : 0.42, manto ? 1.25 : 1.0, 10, 1, true), new T.MeshStandardMaterial({ color: cor, roughness: manto ? 0.95 : 0.8, side: T.DoubleSide })); cap.position.set(-0.05, manto ? 0.15 : 0.25, 0); h.juntas.tronco.add(cap); largar(R, cap);
    const f = { H: h, alvo: null, cor }; PX(R).figs.push(f); return f;
  }
  function limparAto(R) {
    const X = PX(R); X.figs.forEach((f) => { try { f.H.dispose(); } catch (e) { /* ignora */ } }); X.figs = [];
    X.props.forEach((p) => { if (p.parent) p.parent.remove(p); }); X.props = []; X.luzes.forEach((l) => { if (l.parent) l.parent.remove(l); if (l.dispose) l.dispose(); }); X.luzes = [];
    X.geos.forEach((g) => { try { g.dispose(); } catch (e) { /* ignora */ } }); X.geos = []; X.mats.filter((m) => !m.userData.manterMat).forEach((m) => { try { m.dispose(); } catch (e) { /* ignora */ } }); X.mats = X.mats.filter((m) => m.userData.manterMat);
    X.cruz = null; X.flash = null; X.confete = null; X.tochas = null; X.mesa = null; X.flagelo = null; X.judasSai = null; X.captura = null;
    (R.atores || []).forEach((a) => { a.poseFixa = false; a.H.g.visible = true; a.H.g.position.y = R.L.palco.y; const Jt = a.H.juntas; Jt.pelve.position.y = 0.95; ['E', 'D'].forEach((s) => { Jt['ombro' + s].rotation.set(0, 0, 0); Jt['quadril' + s].rotation.set(0, 0, 0); Jt['joelho' + s].rotation.set(0, 0, 0); }); Jt.tronco.rotation.set(0, 0, 0); if (a.H.g.parent !== R.int.robos) R.int.robos.add(a.H.g); a.H.tocar('parado', 0.1); });
  }
  const pose = { ajoelhar(Jt) { Jt.pelve.position.y = 0.5; ['E', 'D'].forEach((s) => { Jt['quadril' + s].rotation.z = 0.15; Jt['joelho' + s].rotation.z = -1.55; Jt['ombro' + s].rotation.z = 0.9; Jt['cotovelo' + s].rotation.z = 1.3; }); Jt.tronco.rotation.z = 0.12; Jt.cabeca.rotation.z = -0.25; },
    sentar(Jt) { Jt.pelve.position.y = 0.55; ['E', 'D'].forEach((s) => { Jt['quadril' + s].rotation.z = 1.5; Jt['joelho' + s].rotation.z = -1.5; }); },
    cruz(Jt) { Jt.ombroE.rotation.set(-1.5, 0, 0); Jt.ombroD.rotation.set(1.5, 0, 0); Jt.cotoveloE.rotation.z = 0; Jt.cotoveloD.rotation.z = 0; Jt.cabeca.rotation.z = -0.35; Jt.quadrilE.rotation.z = 0.08; Jt.quadrilD.rotation.z = 0.08; Jt.joelhoE.rotation.z = -0.2; Jt.joelhoD.rotation.z = -0.2; },
    cansado(Jt) { Jt.tronco.rotation.z = -0.28; Jt.cabeca.rotation.z = -0.3; Jt.ombroE.rotation.z = 0.1; Jt.ombroD.rotation.z = 0.1; } };
  function fixo(a, nome) { a.poseFixa = true; a.andando = false; a.H.mixer.stopAllAction(); pose[nome](a.H.juntas); }
  function ir(R, a, x, z, vel) { if (!a) return; a.alvo = { x, z }; a.andando = true; a.vel = vel || 1; if (!a.poseFixa) a.H.tocar('andar', 0.3); }
  /** guarda o progresso no objeto (blocos do mapa no IndexedDB) */
  function gravar(R, extra) { const v = Object.assign({ ato: R.show ? R.show.ato : 0, em: Date.now() }, extra || {}); R.obj.paixao = v; try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { paixao: v }); } catch (e) { /* ignora */ } }

  /* ═════════════ montagem de cada ato ═════════════ */
  function montarAto(R, S) {
    if (!R.int || !R.atores || !R.atores.length) return; const X = PX(R), P = R.L.palco, T = R.T, k = S.ato; limparAto(R); X.ato = k;
    S.ritmoFala = PECA.atos[k].ritmo || 0.98; gravar(R);
    R.atores.forEach((a) => { a.H.g.visible = PRESENCA[k].indexOf(a.i) >= 0; });
    const cx = P.x, cz = P.z, w = Math.min(P.w, 12), d = Math.min(P.d, 8), jesus = ator(R, J);
    const pos = (a, x, z, ry) => { if (!a) return; a.H.g.position.set(x, P.y, z); a.H.g.rotation.y = ry == null ? -Math.PI / 2 : ry; a.alvo = { x, z }; a.andando = false; };
    if (k === 0) { pos(jesus, cx, cz); fixo(jesus, 'cansado'); pos(ator(R, TENT), cx + w * 0.42, cz - d * 0.2, Math.PI); X.tentador = { base: { x: cx + w * 0.42, z: cz - d * 0.2 } }; }
    else if (k === 1) { pos(jesus, cx - w * 0.4, cz); X.povo = []; for (let i = 0; i < 8; i++) { const ang = i / 8 * TAU, f = figurante(R, [0x8b5e34, 0x6b7280, 0xa16207, 0x57534e, 0x92400e, 0x78716c, 0x7c2d12, 0x4b5563][i], cx + Math.cos(ang) * w * 0.32, cz + Math.sin(ang) * d * 0.32, 0, true); if (f) X.povo.push(f); } pos(ator(R, PEDRO), cx - w * 0.45, cz + d * 0.3); pos(ator(R, JOAO), cx - w * 0.45, cz - d * 0.3); X.rota = X.povo.map((f) => ({ x: f.H.g.position.x * 0.75 + cx * 0.25, z: f.H.g.position.z * 0.75 + cz * 0.25 })); X.iRota = 0; }
    else if (k === 2) { pos(jesus, cx, cz + d * 0.15); pos(ator(R, CAIFAS), cx, cz - d * 0.35, Math.PI / 2); X.fariseus = []; for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6, f = figurante(R, 0x3f1d1d + i * 0x050000, cx + Math.sin(a) * w * 0.45, cz - d * 0.1 - Math.cos(a) * d * 0.2, 0, true); if (f) { X.fariseus.push(f); const ch = new T.Mesh(new T.CylinderGeometry(0.11, 0.13, 0.16, 8), new T.MeshStandardMaterial({ color: 0x1c1917 })); ch.position.set(0, 0.3, 0); f.H.juntas.cabeca.add(ch); largar(R, ch); f.alvo = { x: cx + Math.sin(a) * 1.4, z: cz + d * 0.15 - Math.cos(a) * 1.4 }; f.H.tocar('andar', 0.2); } } }
    else if (k === 3) {
      const mesa = new T.Group(), mad = new T.MeshStandardMaterial({ color: 0x5b3a1a, roughness: 0.7 }), pano = new T.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.9 });
      const tampo = new T.Mesh(new T.BoxGeometry(5.2, 0.08, 1.1), pano); tampo.position.y = 0.78; mesa.add(tampo); [-2.4, 2.4].forEach((x) => [-0.4, 0.4].forEach((z) => { const p = new T.Mesh(new T.BoxGeometry(0.08, 0.74, 0.08), mad); p.position.set(x, 0.37, z); mesa.add(p); }));
      const banco = new T.Mesh(new T.BoxGeometry(5.0, 0.45, 0.35), mad); banco.position.set(0, 0.225, -0.85); mesa.add(banco);
      [[-1.8, 0.2], [-0.9, 0.2], [0, 0.2], [0.9, 0.2], [1.8, 0.2]].forEach(([x]) => { const pao = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), new T.MeshStandardMaterial({ color: 0xc08a4a })); pao.position.set(x, 0.86, 0.1); mesa.add(pao); const calice = new T.Mesh(new T.CylinderGeometry(0.04, 0.02, 0.14, 8), new T.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })); calice.position.set(x + 0.25, 0.89, -0.1); mesa.add(calice); });
      mesa.position.set(cx, P.y, cz - 0.2); prop(R, mesa); X.mesa = mesa;
      const assentos = [[J, 0], [PEDRO, -0.9], [JOAO, 0.9], [JUDAS, 1.8]]; assentos.forEach(([i, x]) => { const a = ator(R, i); if (!a) return; pos(a, cx + x, cz - 1.05, -Math.PI / 2); fixo(a, 'sentar'); });
      [-1.8, -2.4].concat([2.4]).forEach((x) => { const f = figurante(R, 0x6b4f2a, cx + x, cz - 1.05, -Math.PI / 2, false); if (f) pose.sentar(f.H.juntas), f.H.mixer.stopAllAction(); });
    }
    else if (k === 4) { pos(jesus, cx, cz - d * 0.1); fixo(jesus, 'ajoelhar'); pos(ator(R, PEDRO), cx - w * 0.35, cz - d * 0.25); const pd = ator(R, PEDRO); if (pd) fixo(pd, 'sentar'); pos(ator(R, JUDAS), cx + w * 0.55, cz + d * 0.3, Math.PI); ator(R, JUDAS) && (ator(R, JUDAS).H.g.visible = false); }
    else if (k === 5) { pos(jesus, cx, cz); pos(ator(R, PILATOS), cx - w * 0.3, cz - d * 0.3, 0); pos(ator(R, MARIA), cx + w * 0.42, cz + d * 0.2, Math.PI); X.soldado = figurante(R, 0x7f1d1d, cx + 1.2, cz - 0.6, Math.PI, false); prepararSangue(R, jesus); if (X.soldado) { const chicote = new T.Mesh(new T.CylinderGeometry(0.01, 0.006, 0.7, 5), new T.MeshStandardMaterial({ color: 0x3b2410 })); chicote.position.set(0.05, -0.35, 0); X.soldado.H.juntas.maoD.add(chicote); largar(R, chicote); } }
    else if (k === 6) { montarCruz(R, jesus); pos(ator(R, MARIA), cx - 1.6, cz + 1.2, 0.2); pos(ator(R, JOAO), cx - 2.2, cz + 1.0, 0.2); iniciarVento(R); }
    else if (k === 7) { pararVento(R); pos(jesus, cx + 0.6, cz - d * 0.2); jesus.H.g.visible = false; vestirBranco(R, jesus); pos(ator(R, MARIA), cx - w * 0.3, cz + d * 0.2, 0); montarFlash(R); }
  }
  /* ── ato VI: sangue e cortes evolutivos (CanvasTexture + normalMap gerado do relevo) ── */
  function prepararSangue(R, a) {
    if (!a) return; const T = R.T, X = PX(R), mk = (w) => { const c = document.createElement('canvas'); c.width = c.height = w; return c; };
    const cor = mk(256), alt = mk(256), nor = mk(256), gc = cor.getContext('2d'), ga = alt.getContext('2d'); gc.fillStyle = '#ffffff'; gc.fillRect(0, 0, 256, 256); ga.fillStyle = '#808080'; ga.fillRect(0, 0, 256, 256);
    const txC = new T.CanvasTexture(cor), txN = new T.CanvasTexture(nor); if (T.SRGBColorSpace) txC.colorSpace = T.SRGBColorSpace;
    const mats = []; a.H.g.traverse((m) => { if (m.isMesh && m.material && !m.userData.matOriginal) { m.userData.matOriginal = m.material; const mt = new T.MeshStandardMaterial({ color: m.material.color ? m.material.color.clone() : new T.Color(0xd9c7a3), roughness: 0.75, metalness: 0.05, map: txC, normalMap: txN }); mt.normalScale = new T.Vector2(0, 0); mt.userData.manterMat = true; m.material = mt; mats.push(mt); X.mats.push(mt); } });
    X.sangue = { cor, alt, nor, gc, ga, txC, txN, mats, a }; X.tx.push(txC, txN); atualizarNormal(X.sangue);
  }
  function golpe(R) {
    const X = PX(R), s = X.sangue; if (!s) return; X.golpes++; const n = X.golpes;
    for (let k = 0; k < 6; k++) { const x = Math.random() * 256, y = Math.random() * 256, l = 30 + Math.random() * 70, ang = -0.6 + Math.random() * 1.2;
      s.gc.strokeStyle = 'rgba(' + (120 + Math.random() * 40 | 0) + ',8,8,' + (0.55 + Math.random() * 0.35) + ')'; s.gc.lineWidth = 2 + Math.random() * 4; s.gc.beginPath(); s.gc.moveTo(x, y); s.gc.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); s.gc.stroke();
      s.gc.fillStyle = 'rgba(110,0,0,.45)'; for (let q = 0; q < 4; q++) { s.gc.beginPath(); s.gc.arc(x + Math.random() * 20, y + 4 + Math.random() * 30, 1 + Math.random() * 2.5, 0, TAU); s.gc.fill(); }
      s.ga.strokeStyle = 'rgba(0,0,0,.8)'; s.ga.lineWidth = 3; s.ga.beginPath(); s.ga.moveTo(x, y); s.ga.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); s.ga.stroke(); s.ga.strokeStyle = 'rgba(255,255,255,.5)'; s.ga.lineWidth = 1.5; s.ga.beginPath(); s.ga.moveTo(x + 2, y - 2); s.ga.lineTo(x + 2 + Math.cos(ang) * l, y - 2 + Math.sin(ang) * l); s.ga.stroke(); }
    atualizarNormal(s); s.txC.needsUpdate = true; s.mats.forEach((m) => { m.normalScale.set(Math.min(1.6, n * 0.2), Math.min(1.6, n * 0.2)); m.roughness = Math.max(0.35, 0.75 - n * 0.04); m.color.lerp(new R.T.Color(0x9a3a2a), 0.05); m.needsUpdate = true; });
  }
  /** normalMap a partir do mapa de relevo (diferenças centrais — Sobel simples) */
  function atualizarNormal(s) {
    const W = 256, a = s.ga.getImageData(0, 0, W, W).data, out = s.nor.getContext('2d'), img = out.createImageData(W, W), o = img.data, h = (x, y) => a[(((y + W) % W) * W + ((x + W) % W)) * 4] / 255;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const dx = (h(x + 1, y) - h(x - 1, y)) * 2.5, dy = (h(x, y + 1) - h(x, y - 1)) * 2.5, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4; o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (-dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255; }
    out.putImageData(img, 0, 0); s.txN.needsUpdate = true;
  }
  function restaurarMateriais(R) { const X = PX(R); (R.atores || []).forEach((a) => a.H.g.traverse((m) => { if (m.isMesh && m.userData.matOriginal) { m.material = m.userData.matOriginal; delete m.userData.matOriginal; } })); X.mats.filter((m) => m.userData.manterMat).forEach((m) => m.dispose()); X.mats = X.mats.filter((m) => !m.userData.manterMat); X.tx.forEach((t) => t.dispose()); X.tx = []; X.sangue = null; }
  /* ── ato VII: a cruz sobe (interpolação suave), vento de tempestade, apagão de 3 quadros ── */
  function montarCruz(R, a) {
    const T = R.T, P = R.L.palco, X = PX(R), piv = new T.Group(), mad = new T.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.95 });
    const haste = new T.Mesh(new T.BoxGeometry(0.22, 4.2, 0.22), mad); haste.position.y = 2.1; piv.add(haste); const trave = new T.Mesh(new T.BoxGeometry(2.4, 0.2, 0.2), mad); trave.position.y = 3.3; piv.add(trave);
    const placa = new T.Mesh(new T.BoxGeometry(0.5, 0.18, 0.04), new T.MeshStandardMaterial({ color: 0xe7e0cc })); placa.position.set(0, 3.95, 0.12); piv.add(placa);
    piv.position.set(P.x, P.y, P.z - 0.6); piv.rotation.x = -Math.PI / 2; prop(R, piv); X.cruz = { piv, t: 0, dur: 4.5 };
    if (a) { fixo(a, 'cruz'); piv.add(a.H.g); a.H.g.position.set(0, 1.72, 0.17); a.H.g.rotation.y = -Math.PI / 2; }   /* ombros na altura da trave (3,3 m) */
    if (R.show) R.show.segurar = 5;   /* a primeira palavra espera a cruz terminar de subir */
  }
  function iniciarVento(R) {
    const S = R.show, A = S && S.ctx; if (!A || !S.ent) return; const X = PX(R);
    try {
      const n = A.createBufferSource(), bp = A.createBiquadFilter(), g = A.createGain(), lfo = A.createOscillator(), lg = A.createGain(), b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
      n.buffer = b; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.8; lfo.frequency.value = 0.13; lg.gain.value = 320; lfo.connect(lg); lg.connect(bp.frequency); g.gain.setValueAtTime(0.0001, A.currentTime); g.gain.linearRampToValueAtTime(0.22, A.currentTime + 3);
      n.connect(bp); bp.connect(g); g.connect(S.ent); n.start(); lfo.start(); X.vento = { n, lfo, g, A };
    } catch (e) { /* sem áudio */ }
  }
  function pararVento(R) { const X = PX(R), v = X.vento; if (!v) return; try { v.g.gain.setTargetAtTime(0.0001, v.A.currentTime, 0.5); setTimeout(() => { try { v.n.stop(); v.lfo.stop(); v.g.disconnect(); } catch (e) { /* ignora */ } }, 2500); } catch (e) { /* ignora */ } X.vento = null; }
  /* ── ato VIII: túnica branca, luz do sepulcro (shader), portões e confetes ── */
  function vestirBranco(R, a) {
    if (!a) return; restaurarMateriais(R); const T = R.T, X = PX(R), br = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 0.55, roughness: 0.45 }); br.userData.manterMat = true; X.mats.push(br);
    a.H.g.traverse((m) => { if (m.isMesh && m.material && !m.userData.matOriginal) { m.userData.matOriginal = m.material; m.material = br; } });
  }
  function montarFlash(R) {
    const T = R.T, P = R.L.palco, X = PX(R);
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uK; void main(){ vec2 p = vUv - vec2(0.5, 0.25); float r = length(p * vec2(1.0, 1.3)); float raios = 0.5 + 0.5 * sin(atan(p.y, p.x) * 14.0 + uT * 2.0); float a = uK * (exp(-r * 3.2) * 1.6 + raios * exp(-r * 2.0) * 0.6); gl_FragColor = vec4(vec3(1.0, 0.97, 0.88) * a, a); }' });
    const m = new T.Mesh(new T.PlaneGeometry(9, 7), mat); m.position.set(P.x, P.y + 2.6, P.z - Math.min(P.d, 8) * 0.45); prop(R, m); X.flash = { m, t: 0 };
  }
  function soltarConfete(R) {
    const T = R.T, P = R.L.palco, X = PX(R), n = 700, pos = new Float32Array(n * 3), cor = new Float32Array(n * 3), vel = [];
    const pal = [[1, 0.85, 0.2], [1, 1, 1], [0.9, 0.2, 0.3], [0.3, 0.6, 1], [0.4, 0.9, 0.5]];
    for (let i = 0; i < n; i++) { pos[i * 3] = P.x + (Math.random() - 0.5) * 16; pos[i * 3 + 1] = P.y + 6 + Math.random() * 5; pos[i * 3 + 2] = P.z + Math.random() * 14; const c = pal[i % pal.length]; cor.set(c, i * 3); vel.push(0.6 + Math.random() * 0.9); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3));
    const pts = new T.Points(g, new T.PointsMaterial({ size: 0.09, vertexColors: true })); prop(R, pts); X.confete = { pts, vel, t: 0 };
  }

  /* ═════════════ ganchos do teatro ═════════════ */
  ENG.ganchos.push({
    cenario, cartaz,
    robos(R, S) { if (!ativo(R)) return; carregarFalas(); R.paixao = null; montarAto(R, S); },
    ato(R, S) { if (ativo(R)) montarAto(R, S); },
    fala(R, S, i) {
      if (!ativo(R)) return; const X = PX(R), k = S.ato, P = R.L.palco, w = Math.min(P.w, 12), jesus = ator(R, J);
      if (k === 0) { const t = ator(R, TENT); if (!t) return; if (i % 2 === 0) ir(R, t, P.x + 0.9, P.z - 0.2, 0.8); else if (i === 5) { ir(R, t, P.x + w * 0.6, P.z - 2.5, 1.6); X.tentadorSai = 2.5; } else ir(R, t, X.tentador.base.x, X.tentador.base.z, 0.9); }
      if (k === 1 && jesus && X.rota && X.rota.length) { const r = X.rota[X.iRota++ % X.rota.length]; ir(R, jesus, r.x, r.z, 0.7); (X.povo || []).forEach((f, j) => { if ((j + i) % 3 === 0) f.H.tocar('acenar', 0.3); else f.H.tocar('olhar', 0.3); }); }
      if (k === 3 && i === 5) { const jd = ator(R, JUDAS); if (jd) { jd.poseFixa = false; jd.H.juntas.pelve.position.y = 0.95; ['E', 'D'].forEach((s) => { jd.H.juntas['quadril' + s].rotation.z = 0; jd.H.juntas['joelho' + s].rotation.z = 0; }); ir(R, jd, P.x + w * 0.6, P.z - 0.6, 1.7); X.judasSai = { a: jd, t: 0 };
        const TMg = window.TimeManager, h = TMg && TMg.hora ? TMg.hora() : null; try { window.dispatchEvent(new CustomEvent('paixao:judas', { detail: { teatro: R.id, hora: h, em: Date.now() } })); } catch (e) { /* ignora */ } S.segurar = 3.5; } }
      if (k === 4 && i === 3) { const jd = ator(R, JUDAS); if (jd) { jd.H.g.visible = true; ir(R, jd, P.x + 0.7, P.z, 1.2); } X.tochas = []; for (let g = 0; g < 2; g++) { const f = figurante(R, 0x3a3a2a, P.x + w * 0.6, P.z + (g ? 1 : -1), Math.PI, false); if (!f) continue; const fogo = new R.T.Mesh(new R.T.SphereGeometry(0.07, 8, 6), new R.T.MeshBasicMaterial({ color: 0xffa040 })); fogo.position.set(0.05, -0.32, 0); f.H.juntas.maoD.add(fogo); largar(R, fogo); const luz = new R.T.PointLight(0xff8a30, 6, 7, 2); luz.position.copy(fogo.position); f.H.juntas.maoD.add(luz); X.luzes.push(luz); f.H.juntas.ombroD.rotation.z = 1.4; f.alvo = { x: P.x + 1.6, z: P.z + (g ? 0.8 : -0.8) }; f.H.tocar('andar', 0.2); X.tochas.push({ f, luz, fase: Math.random() * 6 }); } }
      if (k === 4 && i === 6) { X.captura = { t: 0 }; if (jesus) { jesus.poseFixa = false; jesus.H.juntas.pelve.position.y = 0.95; ['E', 'D'].forEach((s) => { jesus.H.juntas['quadril' + s].rotation.z = 0; jesus.H.juntas['joelho' + s].rotation.z = 0; }); } }
      if (k === 5 && i === 3) { X.flagelo = { n: 0, t: 0 }; S.segurar = 12; }
      if (k === 6 && i === 6) { X.apagao = 3; R.palcoLuz = 0; R.palcoAlvo = 0; }
      if (k === 7 && i === 1 && jesus) { jesus.H.g.visible = true; ir(R, jesus, P.x + 0.4, P.z + 0.6, 0.6); if (X.flash) X.flash.boost = 1; }
      if (k === 7 && i === PECA.atos[7].falas.length - 1) { X.final = { t: 0 }; }
    },
    quadro(R, dt) {
      if (!R.paixao) return; const X = R.paixao, P = R.L.palco;
      X.figs.forEach((f) => { f.H.mixer.update(dt); if (f.alvo) { const g = f.H.g, dx = f.alvo.x - g.position.x, dz = f.alvo.z - g.position.z, d = Math.hypot(dx, dz); if (d < 0.06) { f.alvo = null; f.H.tocar('parado', 0.3); } else { const v = Math.min(d, dt * 1.0); g.position.x += dx / d * v; g.position.z += dz / d * v; g.rotation.y = Math.atan2(-dz, dx); } } });
      if (X.tentadorSai != null) { X.tentadorSai -= dt; if (X.tentadorSai <= 0) { const t = ator(R, TENT); if (t) t.H.g.visible = false; X.tentadorSai = null; } }
      if (X.judasSai) { const j = X.judasSai; j.t += dt; if (j.t > 1.6) { j.a.H.g.position.y = P.y - Math.min(2.5, (j.t - 1.6) * 1.6); if (j.t > 3.4) { j.a.H.g.visible = false; X.judasSai = null; } } }
      if (X.tochas) X.tochas.forEach((t) => { t.fase += dt * 11; t.luz.intensity = 5 + 1.6 * Math.sin(t.fase) + 0.8 * Math.sin(t.fase * 2.7); });
      if (X.captura) { X.captura.t += dt; const j = ator(R, J); if (j && X.captura.t > 1.2 && !X.captura.foi) { X.captura.foi = true; ir(R, j, P.x + Math.min(P.w, 12) * 0.55, P.z, 0.9); (X.tochas || []).forEach((t, q) => { t.f.alvo = { x: P.x + Math.min(P.w, 12) * 0.55 + 0.6, z: P.z + (q ? 0.7 : -0.7) }; t.f.H.tocar('andar', 0.2); }); } }
      if (X.flagelo && R.show) { const fl = X.flagelo; fl.t += dt; if (fl.n < 8 && fl.t > 1.3) { fl.t = 0; fl.n++; golpe(R); if (X.soldado) { X.soldado.H.tocar('trabalhar', 0.05); setTimeout(() => { try { X.soldado && X.soldado.H.tocar('parado', 0.2); } catch (e) { /* ignora */ } }, 600); } const j = ator(R, J); if (j) { j.H.juntas.tronco.rotation.z = -0.35; setTimeout(() => { try { j.H.juntas.tronco.rotation.z = -0.15; } catch (e) { /* ignora */ } }, 300); } } if (fl.n >= 8) X.flagelo = null; }
      if (X.cruz && X.cruz.t < X.cruz.dur) { X.cruz.t = Math.min(X.cruz.dur, X.cruz.t + dt); X.cruz.piv.rotation.x = -Math.PI / 2 * (1 - ease(X.cruz.t / X.cruz.dur)); }
      if (X.apagao != null) { X.apagao--; R.palcoLuz = 0; if (R.int && R.int.luzes) R.int.luzes.spots.forEach((s) => { s.intensity = 0; }); if (X.apagao <= 0) { X.apagao = null; R.palcoAlvo = 0.45; } }
      if (X.flash) { const f = X.flash; f.t += dt; const alvo = f.boost ? 1 : 0.35; f.k = (f.k || 0) + (alvo - (f.k || 0)) * Math.min(1, dt * 1.5); f.m.material.uniforms.uT.value = f.t; f.m.material.uniforms.uK.value = f.k * (1 + 0.08 * Math.sin(f.t * 5)); }
      if (X.final) { X.final.t += dt; if (X.final.t > 2 && !X.confete) { soltarConfete(R); R.portasAbertas = true; gravar(R, { concluida: true, ato: 7 }); } }
      if (X.confete) { const c = X.confete, p = c.pts.geometry.attributes.position; c.t += dt; for (let i = 0; i < c.vel.length; i++) { let y = p.getY(i) - c.vel[i] * dt; if (y < P.y) y = P.y + 6 + Math.random() * 3; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(c.t * 2 + i) * dt * 0.3); } p.needsUpdate = true; }
    },
    fim(R) {
      if (!R.paixao) return; pararVento(R); limparAto(R); restaurarMateriais(R); R.portasAbertas = false;
      R.paixao = null;
    },
  });

  /** retoma a peça a partir do ato gravado (ou do ato `ato`) */
  function retomar(id, ato) {
    const R = ENG.RT.get(id); if (!R) return null; const S = ENG.iniciar(id, 'peca', 'paixao'); if (!S) return null;
    const k = Math.max(0, Math.min(7, ato != null ? ato : ((R.obj.paixao && !R.obj.paixao.concluida && R.obj.paixao.ato) || 0)));
    if (k > 0) { S.ato = k - 1; S.fase = 'entreato'; S.t = 3; R.dimAlvo = 0; R.palcoAlvo = 1; }
    return S;
  }
  window.ChristPassionTheaterEngine = { PECA, PRESENCA, retomar, golpe, cenario, NOTA_DIRECAO, montarAto };
})();
