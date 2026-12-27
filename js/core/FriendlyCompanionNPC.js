/* js/core/FriendlyCompanionNPC.js — [169ª rodada, 05/10/2026] Personagens assistentes amigáveis: a Ovelha e o Urso de pelúcia (window.FriendlyCompanionNPC).
 *
 * Pedidos (2 prompts "personagem amigável"):
 *  1) "Personagem Assistente Amigável (FriendlyCompanionNPC) [...] reduzir o estresse do usuário, melhorar o humor através de interações carismáticas
 *     e fornecer suporte visual reativo." AnimationMixer + crossFadeTo; flutuação senoidal com Tween.js no IDLE; estados IDLE, TRACKING, CELEBRATING,
 *     STRESS_RELIEF; balão de fala HTML; reação aos chamados (TroubleshootingEngine) e a falhas críticas; nunca bloquear cliques; liga/desliga e
 *     intensidade dos avisos; persistência no IndexedDB; dispose() ao desativar.
 *  2) "duas opções: uma Ovelha (expressiva e acolhedora) e um Urso de Pelúcia (feição neutra, diálogos realistas sobre a vida cotidiana e profissional,
 *     sem excesso de piadas)." Autômatos que vivem sozinhos no cenário com fila de tarefas (TaskQueue): patrulha, inspeção (PC, rack, impressora) e
 *     descanso; param para interagir ao serem clicados; vão até o setor de um chamado grave; Ovelha celebra muito, Urso acena com a pata.
 *
 * ADAPTAÇÕES (explicadas ao usuário): o app roda em file:/// sem fetch de arquivos locais, então os modelos NÃO vêm de .gltf — são montados por código
 * (esferas, cápsulas e cilindros, ~40 malhas leves) e os "clipes de animação esqueléticos" ('idle', 'andar', 'celebrar', 'observar', 'dormir', 'acenar',
 * 'preocupar', 'lembrar') são THREE.AnimationClip criados aqui com KeyframeTracks sobre as partes nomeadas (pernas, cabeça, braços…). As transições
 * usam THREE.AnimationMixer e action.crossFadeTo() exatamente como num .gltf. O balão é HTML projetado na tela a cada quadro (o mesmo resultado do
 * CSS2DRenderer, que não está no three.global.js do app).
 *
 * TRANSIÇÃO DE ANIMAÇÕES (didático): só uma "ação base" toca por vez. tocar('andar') pega a ação atual, reinicia a nova com peso 1 e chama
 * atual.crossFadeTo(nova, 0,35 s): durante 0,35 s o mixer mistura as duas poses (pesos 1→0 e 0→1), por isso o corpo não "pula" de uma pose para outra.
 * Clipes de uma vez só (celebrar, acenar) usam LoopOnce + clampWhenFinished e, ao terminar (evento 'finished' do mixer), voltam ao 'idle' com outro
 * crossFade. A flutuação/respiração do IDLE é um Tween.js yoyo infinito sobre um grupo intermediário (não briga com as trilhas do mixer).
 *
 * GATILHOS DE BEM-ESTAR (STRESS_RELIEF): o monitor conta cliques no editor (janela de 2 min), tempo de sessão sem pausa (pausa = 5 min sem mexer)
 * e chamados abertos em sequência (taxa de erro). Passou do limiar da intensidade escolhida (baixa/média/alta) e do intervalo mínimo entre avisos →
 * o personagem vai até perto da câmera e fala uma mensagem acolhedora / lembrete de saúde (água, alongar, descansar os olhos) — piadas leves só na Ovelha.
 *
 * CLIQUES: as malhas do personagem têm raycast desligado (o motor do 3D nunca as "vê"); o clique é testado à parte numa esfera de colisão própria e
 * IGNORADO enquanto o usuário desenha/segura algo (construção, cabos, ganchos de rede, peça na mão).
 * FLAGS: isEditMode (Modo Edição do 3D → mostra a esfera de colisão) e isDebugMode (depuração do Infra → estado, tarefa e rota desenhados).
 * [172ª] ANDARES: o personagem tem `piso` (Y = piso × pé-direito) e só muda de andar pela escada (js/core/NavegacaoAndares.js —
 *   Tarefas.irParaAndar planeja a rota, Tarefas.usarEscada sobe/desce); paredes, cômodos e alvos considerados são só os do andar atual.
 * PERSISTÊNCIA (IndexedDB "catalogo-mascote"): ativo, tipo, cor, acessório, intensidade, balões mudos, afeição, histórico de falas e a última posição
 * em cada mapa.
 */
(function () {
  'use strict';
  const T = () => window.THREE;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sortear = (l) => l[Math.floor(Math.random() * l.length)];
  const angDif = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  // ───────────────────────── perfis de personalidade ─────────────────────────
  const PERFIS = {
    ovelha: {
      nome: 'Ovelha', icone: '🐑', velocidade: 0.55, corPadrao: '#f4f1ea', cores: { '#f4f1ea': 'Branca', '#efe3c8': 'Creme', '#c9c9cf': 'Cinza', '#f3cfe0': 'Rosa' },
      saudacao: ['Bééé! Que bom te ver por aqui! 🐑', 'Oi! Vim dar uma voltinha pela maquete. Está ficando linda!', 'Bééém-vindo de volta! Vamos construir coisas incríveis hoje?'],
      conversa: ['Sabia que um bom cabeamento é igual lã bem penteada? Tudo no lugar, sem nó! 🧶', 'Você está mandando muito bem. Cada parede, cada cabo… dá orgulho de ver!', 'Bééé! Se precisar de mim, é só clicar. Estou sempre por perto!', 'Engenheiro de rede é quem mais entende de "pings"… eu entendo de "bééés"! 😄', 'Hoje é um ótimo dia para resolver chamados. E para um lanchinho também!'],
      bemEstar: ['Ei, que tal um copo d\'água? A hidratação deixa as ideias mais fresquinhas! 💧', 'Você está há um tempão aqui. Estica os braços comigo? Para cima… e solta! 🙆', 'Pausa rápida para os olhos: olha para algo longe por 20 segundos. Eu espero! 👀', 'Respira fundo… e solta devagar. Pronto! Agora a maquete fica ainda mais bonita. 🌿', 'Por que o switch nunca fica estressado? Porque ele sempre encontra a porta certa! 😄 Respira um pouco!'],
      alerta: ['Oh não, precisamos resolver isso! Eu vou até lá com você! 😟', 'Bééé! Alguma coisa deu errado ali. Vamos juntos?'],
      celebrar: ['UHUUU! Resolveu! Você é demais! 🎉', 'Bééé! Que orgulho! Chamado fechado com estilo! 🎊', 'Sabia que você ia conseguir! Merece um abraço de lã! 🐑💛'],
      inspecao: ['Hmm, esse aqui parece bem cuidado! ✨', 'Que interessante! Quantos fios coloridos… parecem novelos!', 'Olhei de pertinho: está tudo funcionando? Espero que sim! 🐑'],
      descanso: ['Vou tirar um cochilo de lã… zzz 💤', 'Um descansinho aqui no cantinho. Me chama se precisar!'],
      acordar: ['Bééé! Acordei! O que eu perdi?'],
    },
    urso: {
      nome: 'Urso de pelúcia', icone: '🧸', velocidade: 0.42, corPadrao: '#8a5a35', cores: { '#8a5a35': 'Marrom', '#c18a4a': 'Mel', '#a8724a': 'Caramelo', '#8b8b8b': 'Cinza' },
      saudacao: ['Olá. Estou por aqui, acompanhando o trabalho.', 'Bom ver você de volta. Vamos com calma e método.'],
      conversa: ['Projetos grandes exigem paciência, um passo de cada vez.', 'Erros de fiação acontecem. O importante é saber rastreá-los.', 'Documentar o que foi feito hoje economiza horas amanhã.', 'Uma rede organizada começa com etiquetas nos cabos.', 'Nem todo problema precisa ser resolvido agora. Priorize o que afeta mais gente.', 'Trabalho bem feito costuma ser silencioso. Ninguém nota, e isso é bom.'],
      bemEstar: ['Lembre-se de descansar os olhos por um minuto.', 'Você está há bastante tempo nisso. Uma pausa curta melhora a concentração.', 'Beba um pouco de água. O corpo também precisa de manutenção preventiva.', 'Levante-se e alongue as costas. Dois minutos bastam.', 'Cansaço aumenta a chance de erro. Parar um pouco também é trabalhar bem.'],
      alerta: ['Há uma falha ali. Vamos verificar com calma.', 'Problema detectado naquele setor. Primeiro entender, depois corrigir.'],
      celebrar: ['Bom trabalho. Problema resolvido.', 'Resolvido. Vale anotar a causa para a próxima vez.', 'Isso. Paciência e método funcionam.'],
      inspecao: ['Equipamento em ordem. A ventilação parece adequada.', 'Vale conferir se os cabos deste aqui estão identificados.', 'Manutenção em dia evita surpresas.'],
      descanso: ['Vou descansar um pouco. Descanso também faz parte da rotina.', 'Uma pausa aqui no canto.'],
      acordar: ['Pronto. De volta ao trabalho.'],
    },
  };
  const INTENSIDADE = {   // limiares do monitor de bem-estar
    desligado: null,
    baixa: { cliques: 220, sessaoMin: 90, chamados: 4, intervaloMin: 25, conversaMin: 12 },
    media: { cliques: 150, sessaoMin: 50, chamados: 3, intervaloMin: 12, conversaMin: 6 },
    alta: { cliques: 100, sessaoMin: 30, chamados: 2, intervaloMin: 6, conversaMin: 3 },
  };
  const ACESSORIOS = { nenhum: 'Nenhum', laco: 'Laço', cachecol: 'Cachecol', chapeu: 'Chapéu', oculos: 'Óculos' };

  // ───────────────────────── persistência (IndexedDB) ─────────────────────────
  const BD = {
    _db: null,
    abrir() {
      if (this._db) return Promise.resolve(this._db);
      return new Promise((ok) => { try { const r = indexedDB.open('catalogo-mascote', 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('cfg')) r.result.createObjectStore('cfg'); }; r.onsuccess = () => { this._db = r.result; ok(this._db); }; r.onerror = () => ok(null); } catch (e) { ok(null); } });
    },
    ler(chave) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(null); try { const q = db.transaction('cfg', 'readonly').objectStore('cfg').get(chave); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); } })); },
    gravar(chave, v) { return this.abrir().then((db) => new Promise((ok) => { if (!db) return ok(false); try { const tx = db.transaction('cfg', 'readwrite'); tx.objectStore('cfg').put(v, chave); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); } catch (e) { ok(false); } })); },
  };

  // ───────────────────────── modelo procedural + clipes ─────────────────────────
  function material(cor, ex) { return new (T().MeshLambertMaterial)(Object.assign({ color: cor }, ex || {})); }
  function parte(nome, geo, mat, x, y, z, pai) { const m = new (T().Mesh)(geo, mat); m.name = nome; m.position.set(x, y, z); m.castShadow = true; m.raycast = () => {}; m.userData.semPick = true; m.userData.semTinta = true; (pai || null) && pai.add(m); return m; }
  function pivo(nome, x, y, z, pai) { const g = new (T().Group)(); g.name = nome; g.position.set(x, y, z); pai.add(g); return g; }

  /** Ovelha: corpo de lã (cachos de esferas), cabeça escura com orelhas, 4 pernas com pivô no quadril, rabinho. Frente = +z. ~0,5 m de altura. */
  function modeloOvelha(cor, acessorio) {
    const TH = T(), raiz = new TH.Group(); raiz.name = 'raiz';
    const la = material(cor), escura = material(0x2b2523), olhoB = material(0xffffff), olhoP = material(0x111111, { emissive: 0x050505 });
    const corpo = pivo('corpo', 0, 0.3, 0, raiz), g = new TH.SphereGeometry(1, 12, 9);
    [[0, 0, 0, 0.19], [0.1, 0.04, 0.1, 0.13], [-0.1, 0.04, 0.1, 0.13], [0.1, 0.04, -0.1, 0.13], [-0.1, 0.04, -0.1, 0.13], [0, 0.09, 0.02, 0.14], [0, 0.07, -0.13, 0.12], [0, 0.06, 0.15, 0.12], [0.13, -0.02, 0, 0.11], [-0.13, -0.02, 0, 0.11]].forEach(([x, y, z, r], i) => { const m = parte('la' + i, g, la, x, y, z, corpo); m.scale.setScalar(r); m.scale.z *= 1.15; });
    const cabeca = pivo('cabeca', 0, 0.38, 0.22, raiz);
    const cr = parte('cranio', new TH.SphereGeometry(0.085, 14, 10), escura, 0, 0, 0.03, cabeca); cr.scale.set(0.95, 1, 1.25);
    parte('topete', g, la, 0, 0.07, 0.0, cabeca).scale.set(0.075, 0.05, 0.07);
    [-1, 1].forEach((s) => { const o = parte('orelha' + s, new TH.SphereGeometry(0.05, 8, 6), escura, s * 0.085, 0.02, -0.01, cabeca); o.scale.set(1, 0.38, 0.62); o.rotation.z = s * 0.5;
      parte('olhoB' + s, new TH.SphereGeometry(0.02, 10, 8), olhoB, s * 0.04, 0.025, 0.115, cabeca); parte('olhoP' + s, new TH.SphereGeometry(0.011, 8, 6), olhoP, s * 0.042, 0.027, 0.132, cabeca); });
    parte('focinho', new TH.SphereGeometry(0.03, 10, 8), material(0x3a302d), 0, -0.035, 0.125, cabeca).scale.set(1.3, 0.8, 0.7);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => { const p = pivo('perna' + i, sx * 0.09, 0.22, sz * 0.12, raiz); parte('pernaM' + i, new TH.CylinderGeometry(0.025, 0.022, 0.2, 8), escura, 0, -0.1, 0, p); parte('casco' + i, new TH.CylinderGeometry(0.026, 0.028, 0.03, 8), material(0x151313), 0, -0.21, 0, p); });
    parte('rabo', g, la, 0, 0.33, -0.25, raiz).scale.setScalar(0.06);
    acessorioEm(acessorio, cabeca, raiz, 'ovelha');
    return raiz;
  }
  /** Urso de pelúcia: de pé (bípede), barriga clara, focinho, orelhas redondas, olhos de botão, braços e pernas com pivô. ~0,55 m. */
  function modeloUrso(cor, acessorio) {
    const TH = T(), raiz = new TH.Group(); raiz.name = 'raiz';
    const pelo = material(cor), claro = material(0xe9d2b0), botao = material(0x111111, { emissive: 0x080808 }), nariz = material(0x2a1a12);
    const corpo = pivo('corpo', 0, 0.24, 0, raiz);
    parte('tronco', new TH.SphereGeometry(0.13, 16, 12), pelo, 0, 0, 0, corpo).scale.set(1, 1.15, 0.9);
    parte('barriga', new TH.SphereGeometry(0.09, 14, 10), claro, 0, -0.01, 0.06, corpo).scale.set(1, 1.15, 0.6);
    const cabeca = pivo('cabeca', 0, 0.42, 0.01, raiz);
    parte('cranio', new TH.SphereGeometry(0.11, 16, 12), pelo, 0, 0, 0, cabeca);
    parte('focinho', new TH.SphereGeometry(0.05, 12, 10), claro, 0, -0.03, 0.09, cabeca).scale.set(1.1, 0.85, 0.8);
    parte('nariz', new TH.SphereGeometry(0.018, 10, 8), nariz, 0, -0.012, 0.13, cabeca).scale.set(1.3, 0.9, 0.8);
    [-1, 1].forEach((s) => { parte('orelha' + s, new TH.SphereGeometry(0.042, 12, 8), pelo, s * 0.085, 0.085, -0.01, cabeca).scale.set(1, 1, 0.55); parte('orelhaIn' + s, new TH.SphereGeometry(0.025, 10, 6), claro, s * 0.085, 0.085, 0.008, cabeca).scale.set(1, 1, 0.4); parte('olho' + s, new TH.SphereGeometry(0.014, 10, 8), botao, s * 0.04, 0.025, 0.098, cabeca); });
    [-1, 1].forEach((s) => { const b = pivo(s < 0 ? 'bracoE' : 'bracoD', s * 0.12, 0.31, 0.0, raiz); parte('braco' + s, new TH.CapsuleGeometry(0.035, 0.1, 4, 10), pelo, s * 0.02, -0.07, 0.02, b).rotation.z = s * 0.25;
      const p = pivo(s < 0 ? 'pernaE' : 'pernaD', s * 0.065, 0.14, 0, raiz); parte('perna' + s, new TH.CapsuleGeometry(0.045, 0.07, 4, 10), pelo, 0, -0.06, 0.01, p); parte('pata' + s, new TH.SphereGeometry(0.04, 10, 8), claro, 0, -0.11, 0.035, p).scale.set(1, 0.5, 1.2); });
    acessorioEm(acessorio, cabeca, raiz, 'urso');
    return raiz;
  }
  function acessorioEm(a, cabeca, raiz, tipo) {
    const TH = T(); if (!a || a === 'nenhum') return;
    if (a === 'laco') { const m = material(0xe11d48); [-1, 1].forEach((s) => parte('laco' + s, new TH.ConeGeometry(0.03, 0.05, 8), m, s * 0.028, 0.1, 0, cabeca).rotation.z = s * Math.PI / 2); parte('lacoC', new TH.SphereGeometry(0.013, 8, 6), m, 0, 0.1, 0, cabeca); }
    if (a === 'chapeu') { const m = material(0x1f2937); parte('aba', new TH.CylinderGeometry(0.1, 0.1, 0.012, 16), m, 0, tipo === 'urso' ? 0.1 : 0.075, 0, cabeca); parte('copa', new TH.CylinderGeometry(0.06, 0.065, 0.08, 16), m, 0, tipo === 'urso' ? 0.145 : 0.12, 0, cabeca); }
    if (a === 'cachecol') { const c = parte('cachecol', new TH.TorusGeometry(tipo === 'urso' ? 0.075 : 0.07, 0.022, 8, 18), material(0x2563eb), 0, tipo === 'urso' ? 0.335 : 0.34, tipo === 'urso' ? 0.01 : 0.17, raiz); c.rotation.x = Math.PI / 2 + (tipo === 'urso' ? 0 : 0.5); }
    if (a === 'oculos') { const m = material(0x111111); [-1, 1].forEach((s) => { const o = parte('lente' + s, new TH.TorusGeometry(0.022, 0.004, 6, 16), m, s * 0.04, 0.025, tipo === 'urso' ? 0.105 : 0.135, cabeca); o.rotation.y = 0; }); parte('ponte', new TH.CylinderGeometry(0.003, 0.003, 0.03, 6), m, 0, 0.028, tipo === 'urso' ? 0.105 : 0.135, cabeca).rotation.z = Math.PI / 2; }
  }
  /** Clipes de animação (KeyframeTracks sobre as partes nomeadas) — equivalentes aos clipes 'idle', 'celebrate', 'remind', 'sleep' de um .gltf. */
  function clipes(tipo) {
    const TH = T(), N = (alvo, tempos, valores) => new TH.NumberKeyframeTrack(alvo, tempos, valores), C = (nome, dur, tr) => new TH.AnimationClip(nome, dur, tr);
    const quad = tipo === 'ovelha', pernas = quad ? ['perna0', 'perna1', 'perna2', 'perna3'] : ['pernaE', 'pernaD'];
    const andarP = pernas.map((p, i) => { const fase = quad ? (i === 0 || i === 3 ? 1 : -1) : (i === 0 ? 1 : -1); return N(p + '.rotation[x]', [0, 0.3, 0.6], [0.45 * fase, -0.45 * fase, 0.45 * fase]); });
    const zeroP = pernas.map((p) => N(p + '.rotation[x]', [0, 1], [0, 0]));
    const bracos = quad ? [] : [N('bracoE.rotation[x]', [0, 0.3, 0.6], [-0.35, 0.35, -0.35]), N('bracoD.rotation[x]', [0, 0.3, 0.6], [0.35, -0.35, 0.35])];
    const bracos0 = quad ? [] : [N('bracoE.rotation[x]', [0, 1], [0, 0]), N('bracoD.rotation[x]', [0, 1], [0, 0]), N('bracoD.rotation[z]', [0, 1], [0, 0])];
    const base = (extra) => { extra = extra || []; const nomes = new Set(extra.map((t) => t.name)); return zeroP.concat(bracos0, [N('raiz.position[y]', [0, 1], [0, 0]), N('raiz.rotation[y]', [0, 1], [0, 0]), N('raiz.rotation[z]', [0, 1], [0, 0]), N('cabeca.rotation[x]', [0, 1], [0, 0]), N('cabeca.rotation[z]', [0, 1], [0, 0])]).filter((t) => !nomes.has(t.name)).concat(extra); };   // uma trilha por propriedade (duas trilhas iguais no mesmo clipe se misturariam pela média)
    return {
      idle: C('idle', 2.4, base([N('corpo.scale[y]', [0, 1.2, 2.4], [1, 1.035, 1]), N('corpo.scale[x]', [0, 1.2, 2.4], [1, 1.02, 1])])),
      andar: C('andar', 0.6, andarP.concat(bracos, [N('raiz.position[y]', [0, 0.15, 0.3, 0.45, 0.6], [0, 0.015, 0, 0.015, 0]), N('raiz.rotation[z]', [0, 0.3, 0.6], [0.03, -0.03, 0.03]), N('cabeca.rotation[x]', [0, 1], [0.05, 0.05])])),
      celebrar: C('celebrar', 1.6, base([N('raiz.position[y]', [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.6], [0, 0.22, 0, 0.22, 0, 0, 0]), N('raiz.rotation[y]', [0, 0.8, 1.6], [0, Math.PI, Math.PI * 2]), N('cabeca.rotation[z]', [0, 0.4, 0.8, 1.2, 1.6], [0, 0.3, -0.3, 0.3, 0])].concat(quad ? [] : [N('bracoE.rotation[z]', [0, 0.3, 1.3, 1.6], [0, -2.4, -2.4, 0]), N('bracoD.rotation[z]', [0, 0.3, 1.3, 1.6], [0, 2.4, 2.4, 0])]))),
      observar: C('observar', 3, base([N('cabeca.rotation[x]', [0, 0.6, 2.4, 3], [0, 0.35, 0.35, 0]), N('cabeca.rotation[z]', [0, 0.8, 1.6, 2.4, 3], [0, 0.25, -0.15, 0.25, 0])])),
      dormir: C('dormir', 2, quad
        ? pernas.map((p) => N(p + '.rotation[x]', [0, 2], [1.3 * (p === 'perna0' || p === 'perna1' ? -1 : 1), 1.3 * (p === 'perna0' || p === 'perna1' ? -1 : 1)])).concat([N('raiz.position[y]', [0, 2], [-0.17, -0.17]), N('cabeca.rotation[x]', [0, 1, 2], [0.45, 0.5, 0.45]), N('corpo.scale[y]', [0, 1, 2], [1, 1.05, 1])])
        : [N('raiz.rotation[x]', [0, 2], [-1.45, -1.45]), N('raiz.position[y]', [0, 2], [0.06, 0.06]), N('corpo.scale[y]', [0, 1, 2], [1, 1.05, 1]), N('pernaE.rotation[x]', [0, 2], [0, 0]), N('pernaD.rotation[x]', [0, 2], [0, 0])]),
      acenar: C('acenar', 2, base(quad ? [N('cabeca.rotation[x]', [0, 0.5, 1, 1.5, 2], [0, 0.3, 0, 0.3, 0])] : [N('bracoD.rotation[z]', [0, 0.3, 0.6, 0.9, 1.2, 1.5, 2], [0, 2.3, 2.0, 2.3, 2.0, 2.3, 0]), N('cabeca.rotation[x]', [0, 0.5, 1, 2], [0, 0.15, 0, 0])])),
      preocupar: C('preocupar', 1.2, base([N('cabeca.rotation[y]', [0, 0.2, 0.4, 0.6, 0.8, 1.2], [0, 0.4, -0.4, 0.4, -0.4, 0]), N('corpo.scale[y]', [0, 0.6, 1.2], [1, 0.96, 1])])),
      lembrar: C('lembrar', 1.6, base([N('cabeca.rotation[x]', [0, 0.25, 0.5, 0.75, 1.0, 1.6], [0, 0.3, 0, 0.3, 0, 0])].concat(quad ? [] : [N('bracoE.rotation[z]', [0, 0.4, 1.2, 1.6], [0, -1.2, -1.2, 0])]))),
    };
  }

  // ───────────────────────── fila de tarefas scriptáveis ─────────────────────────
  /** Fila de tarefas do autômato. Cada tarefa: { tipo, rotulo, iniciar(npc), passo(npc, dt) → true quando terminou, fim(npc) }.
   *  interromper(t): descarta a fila e a tarefa atual (com fim()) e começa `t` na hora — usado nos gatilhos do cenário. */
  class TaskQueue {
    constructor() { this.fila = []; this.atual = null; }
    adicionar(t) { this.fila.push(t); return this; }
    interromper(t) { if (this.atual && this.atual.fim) try { this.atual.fim(this._npc); } catch (e) { /* ignora */ } this.atual = null; this.fila = t ? [t] : []; return this; }
    vazia() { return !this.atual && !this.fila.length; }
    passo(npc, dt) {
      this._npc = npc;
      if (!this.atual) { this.atual = this.fila.shift() || null; if (this.atual) { this.atual.t = 0; if (this.atual.iniciar) this.atual.iniciar(npc); } }
      if (!this.atual) return;
      this.atual.t += dt; let feito = false; try { feito = this.atual.passo ? this.atual.passo(npc, dt) : true; } catch (e) { console.warn('[Mascote] tarefa', e); feito = true; }
      if (feito || this.atual.t > (this.atual.limite || 60)) { if (this.atual.fim) try { this.atual.fim(npc); } catch (e) { /* ignora */ } this.atual = null; }
    }
  }
  const Tarefas = {
    /** Caminha até (x, z) em linha reta, girando suave para a direção (lerp do ângulo) e acelerando/desacelerando (MathUtils.lerp na velocidade). */
    irPara(x, z, rotulo) {
      return { tipo: 'ir', rotulo: rotulo || 'caminhando', limite: 40,
        iniciar(n) { const ok = n.caminhoLivre(n.pos.x, n.pos.z, x, z); this.alvo = ok ? { x, z } : n.pontoAntesDaParede(x, z); n.rota = this.alvo; n.tocar('andar'); n.estado = n.estado === 'ALERT' ? 'ALERT' : 'WALKING'; },
        passo(n, dt) {
          const dx = this.alvo.x - n.pos.x, dz = this.alvo.z - n.pos.z, d = Math.hypot(dx, dz); if (d < 0.08) return true;
          const ang = Math.atan2(dx, dz); n.rumo += angDif(n.rumo, ang) * Math.min(1, dt * 5);
          const alinhado = Math.abs(angDif(n.rumo, ang)) < 0.6, alvoV = alinhado ? n.perfil.velocidade * Math.min(1, d / 0.4 + 0.25) : 0.05;
          n.vel = T().MathUtils.lerp(n.vel, alvoV, Math.min(1, dt * 4));
          const passo = Math.min(d, n.vel * dt); n.pos.x += Math.sin(n.rumo) * passo; n.pos.z += Math.cos(n.rumo) * passo; n.pos.y = n.piso * n._H(); return false;
        },
        fim(n) { n.vel = 0; n.rota = null; } };
    },
    olharPara(x, z) { return { tipo: 'virar', rotulo: 'virando', limite: 3, passo(n, dt) { const a = Math.atan2(x - n.pos.x, z - n.pos.z), d = angDif(n.rumo, a); n.rumo += d * Math.min(1, dt * 6); return Math.abs(d) < 0.05; } }; },
    animar(nome, seg, estado, rotulo, manter) { return { tipo: 'anim', rotulo: rotulo || nome, limite: seg + 1, iniciar(n) { n.tocar(nome); if (estado) n.estado = estado; }, passo(n) { return this.t >= seg; }, fim(n) { if (n.estado === estado && !manter) n.estado = 'IDLE'; } }; },   // manter: o estado continua (ex.: ALERT até o fim da sequência)
    falar(texto, seg) { return { tipo: 'falar', rotulo: 'falando', limite: (seg || 4) + 1, iniciar(n) { n.falar(texto, seg); }, passo() { return this.t >= Math.min(1.2, seg || 4); } }; },
    dormir(seg) { return { tipo: 'dormir', rotulo: 'descansando', limite: seg + 2, iniciar(n) { n.tocar('dormir'); n.estado = 'RESTING'; }, passo(n) { return this.t >= seg; }, fim(n) { n.estado = 'IDLE'; n.tocar('idle'); } }; },
    /** [172ª] Sobe/desce uma escada (aresta do NavegacaoAndares): do pé ao topo (ou o contrário) em linha reta, com o Y no plano dos degraus;
     *  só no fim troca o andar do personagem — a escada é o único jeito de mudar de andar. */
    usarEscada(e) {
      return { tipo: 'escada', rotulo: e.subir ? 'subindo a escada' : 'descendo a escada', limite: 40,
        iniciar(n) { this.ini = e.subir ? e.pe : e.topo; this.fim_ = e.subir ? e.topo : e.pe; this.y0 = e.origem * n._H(); this.y1 = e.destino * n._H(); n._naEscada = true; n.tocar('andar'); n.estado = 'WALKING'; },
        passo(n, dt) {
          const dx = this.fim_.x - n.pos.x, dz = this.fim_.z - n.pos.z, d = Math.hypot(dx, dz);
          const ang = Math.atan2(dx, dz); n.rumo += angDif(n.rumo, ang) * Math.min(1, dt * 5);
          const v = n.perfil.velocidade * 0.6, passo = Math.min(d, v * dt); n.pos.x += Math.sin(ang) * passo; n.pos.z += Math.cos(ang) * passo;
          /* Y no plano da escada: projeção da posição no sentido da subida (0 no 1º degrau, 1 no último) */
          const lp = (n.pos.x - e.escada.x) * e.g.x + (n.pos.z - e.escada.y) * e.g.z, f = Math.max(0, Math.min(1, (lp + e.prof / 2) / e.prof)), yb = Math.min(this.y0, this.y1);
          n.pos.y = yb + Math.abs(this.y1 - this.y0) * f;
          return d - passo < 0.06;
        },
        fim(n) { n._naEscada = false; n.piso = e.destino; n.pos.y = e.destino * n._H(); n.vel = 0; } };
    },
    /** [172ª] Vai até (x, z) no andar `piso`: se for outro andar, planeja a rota pelas escadas (NavegacaoAndares.rota) e enfileira
     *  ir até o pé → usar a escada → … → ir até o ponto. Sem escada ligando os andares, desiste (fala que não tem como chegar). */
    irParaAndar(x, z, piso, rotulo) {
      return { tipo: 'rota', rotulo: rotulo || 'planejando o caminho', limite: 2,
        iniciar(n) {
          const m = n.mapa(), r = window.NavegacaoAndares && m ? NavegacaoAndares.rota(m, n.piso, piso) : (piso === n.piso ? [] : null);
          const l = [];
          if (!r) { l.push(Tarefas.falar(n.tipo === 'ovelha' ? 'Não acho uma escada para chegar lá… 🐑' : 'Sem escada até lá.', 3)); }
          else { r.forEach((e) => { const a = e.subir ? e.pe : e.topo; l.push(Object.assign(Tarefas.irPara(a.x, a.z, 'indo até a escada'), { limite: 40 })); l.push(Tarefas.usarEscada(e)); }); l.push(Object.assign(Tarefas.irPara(x, z, rotulo || 'caminhando'), { limite: 40 })); }
          n.tarefas.fila.unshift(...l);
        },
        passo() { return true; } };
    },
    ocioso(seg) { return { tipo: 'ocioso', rotulo: 'parado', limite: seg + 1, iniciar(n) { n.tocar('idle'); n.estado = 'IDLE'; }, passo(n) { return this.t >= seg; } }; },
  };

  // ───────────────────────── o personagem ─────────────────────────
  class FriendlyCompanionNPC {
    constructor(engine, cfg) {
      this.engine = engine; this.cfg = cfg; this.tipo = cfg.tipo === 'urso' ? 'urso' : 'ovelha'; this.perfil = PERFIS[this.tipo];
      this.isCompanionActive = true;
      this.estado = 'IDLE'; this.tarefas = new TaskQueue(); this.pos = { x: 0, z: 0, y: 0 }; this.piso = 0; this._naEscada = false; this.rumo = 0; this.vel = 0; this.rota = null;
      this.grupo = new (T().Group)(); this.grupo.name = 'mascote:' + this.tipo; this.grupo.userData.semPick = true; this.grupo.userData.skip2D = true;
      this.flutua = new (T().Group)(); this.flutua.name = 'flutua'; this.grupo.add(this.flutua);
      this.modelo = (this.tipo === 'urso' ? modeloUrso : modeloOvelha)(cfg.cor || this.perfil.corPadrao, cfg.acessorio); this.flutua.add(this.modelo);
      this.cabeca = this.modelo.getObjectByName('cabeca'); this._cabecaQ = new (T().Quaternion)();
      this.mixer = new (T().AnimationMixer)(this.modelo); this.clips = clipes(this.tipo); this.acoes = {};
      Object.keys(this.clips).forEach((k) => { const a = this.mixer.clipAction(this.clips[k]); if (k === 'celebrar' || k === 'acenar' || k === 'preocupar' || k === 'lembrar') { a.setLoop(T().LoopOnce, 1); a.clampWhenFinished = true; } this.acoes[k] = a; });
      this.mixer.addEventListener('finished', (e) => { if (e.action === this.acaoAtual) this.tocar(this.vel > 0.05 ? 'andar' : 'idle'); });
      this.acaoAtual = null; this.tocar('idle');
      this.hitbox = new (T().Sphere)(new (T().Vector3)(), 0.34);
      this._debug = null; this._balao = null; this._balaoAte = 0; this._olharAte = 0; this._olhar = null; this._indicador = null; this._particulas = null;
      engine.scene.add(this.grupo);
    }
    /** Troca de animação com crossfade (0,35 s): a ação anterior perde peso enquanto a nova ganha. */
    tocar(nome, fade = 0.35) {
      const nova = this.acoes[nome]; if (!nova || nova === this.acaoAtual && nova.isRunning()) return;
      nova.reset(); nova.setEffectiveWeight(1); nova.enabled = true; nova.play();
      if (this.acaoAtual && this.acaoAtual !== nova) this.acaoAtual.crossFadeTo(nova, fade, false);
      this.acaoAtual = nova; this._nomeAnim = nome; this._flutuacao(nome === 'idle');
    }
    /** IDLE: flutuação/respiração senoidal leve no eixo Y com Tween.js (yoyo infinito, Sinusoidal.InOut). */
    _flutuacao(on) {
      if (this._twF) { try { this._twF.stop(); } catch (e) { /* ignora */ } this._twF = null; }
      if (!on || !window.TWEEN) { this.flutua.position.y = 0; return; }
      const k = { y: 0 }; this._twF = new TWEEN.Tween(k).to({ y: this.tipo === 'urso' ? 0.006 : 0.012 }, 1300).easing(TWEEN.Easing.Sinusoidal.InOut).yoyo(true).repeat(Infinity).onUpdate(() => { this.flutua.position.y = k.y; }).start();
    }
    colocar(x, z, rumo, piso) { this.pos.x = x; this.pos.z = z; if (rumo != null) this.rumo = rumo; if (piso != null) this.piso = piso; this.pos.y = this.piso * this._H(); this._aplicarPos(); }
    /** [172ª] Pé-direito do mapa (Y do andar = piso × pé-direito). */
    _H() { const m = this.mapa(); return (m && m.alturaPiso) || 2.8; }
    _aplicarPos() { this.grupo.position.set(this.pos.x, this.pos.y, this.pos.z); this.grupo.rotation.y = this.rumo; this.hitbox.center.set(this.pos.x, this.pos.y + 0.28, this.pos.z); }

    // ─────────── chão, paredes e alvos ───────────
    mapa() { return window.View3D && View3D._map; }
    _paredes() { const m = this.mapa(); return ((m && m.walls) || []).filter((w) => (w.piso || 0) === this.piso && w.x1 != null); }
    /** Cruza alguma parede (fora do vão de uma porta)? */
    caminhoLivre(x0, z0, x1, z1) { return !this._cruzamento(x0, z0, x1, z1); }
    _cruzamento(x0, z0, x1, z1) {
      const m = this.mapa(); let melhor = null;
      this._paredes().forEach((w) => {
        const r = inter(x0, z0, x1, z1, w.x1, w.y1, w.x2, w.y2); if (!r) return;
        const porta = ((m && m.portas) || []).some((d) => { if (d.parentWallId !== w.id || !window.Mapping) return false; const p = Mapping.resolveDoorWindowPos(m, d); return Math.hypot(p.x - r.x, p.y - r.z) < (d.largura || 0.8) / 2 - 0.12; });
        if (!porta && (!melhor || r.t < melhor.t)) melhor = r;
      });
      return melhor;
    }
    pontoAntesDaParede(x, z) { const r = this._cruzamento(this.pos.x, this.pos.z, x, z); if (!r) return { x, z }; const d = Math.hypot(x - this.pos.x, z - this.pos.z), k = Math.max(0, r.t - 0.35 / Math.max(0.01, d)); return { x: this.pos.x + (x - this.pos.x) * k, z: this.pos.z + (z - this.pos.z) * k }; }
    /** Ponto de piso válido: dentro de um cômodo (ou do contorno das paredes), longe de objetos e alcançável sem atravessar parede. */
    pontoDoPiso(tent = 14) {
      const m = this.mapa(); if (!m) return null; const E = window.Eletrica; let cs = (m.eletrica && m.eletrica.comodos) || [];
      if (!cs.length && E && E.sincronizarComodos) { try { E.sincronizarComodos(m); cs = (m.eletrica && m.eletrica.comodos) || []; } catch (e) { /* ignora */ } }
      cs = cs.filter((c) => (c.piso || 0) === this.piso);   /* [172ª] só os cômodos do andar em que o personagem está */
      const ws = this._paredes(); let caixa = null;
      if (ws.length) { const xs = ws.flatMap((w) => [w.x1, w.x2]), zs = ws.flatMap((w) => [w.y1, w.y2]); caixa = { x0: Math.min(...xs) + 0.4, x1: Math.max(...xs) - 0.4, z0: Math.min(...zs) + 0.4, z1: Math.max(...zs) - 0.4 }; }
      else caixa = { x0: this.pos.x - 3, x1: this.pos.x + 3, z0: this.pos.z - 3, z1: this.pos.z + 3 };
      const objs = (m.objects || []).filter((o) => Mapping.andarEfetivo(o) === this.piso && o.tipo !== 'piso' && !(Mapping.alturaNoAndar(m, o) > 1.2));
      for (let i = 0; i < tent; i++) {
        let x, z; const c = cs.length && Math.random() < 0.85 ? sortear(cs) : null;
        if (c && c.pontos && c.pontos.length > 2) { const xs = c.pontos.map((p) => +p[0]), zs = c.pontos.map((p) => +p[1]); x = Math.min(...xs) + 0.4 + Math.random() * Math.max(0, Math.max(...xs) - Math.min(...xs) - 0.8); z = Math.min(...zs) + 0.4 + Math.random() * Math.max(0, Math.max(...zs) - Math.min(...zs) - 0.8); if (!dentroPol(x, z, c.pontos)) continue; }
        else { x = caixa.x0 + Math.random() * Math.max(0.1, caixa.x1 - caixa.x0); z = caixa.z0 + Math.random() * Math.max(0.1, caixa.z1 - caixa.z0); }
        if (objs.some((o) => Math.hypot(o.x - x, o.y - z) < raioObj(o) + 0.3)) continue;
        if (Math.hypot(x - this.pos.x, z - this.pos.z) < 0.8) continue;
        if (!this.caminhoLivre(this.pos.x, this.pos.z, x, z)) continue;
        return { x, z };
      }
      return null;
    }
    /** Dentro de algum cômodo (ou, sem cômodos, dentro do contorno das paredes)? */
    noPiso(x, z) { const m = this.mapa(); if (!m) return false; const cs = ((m.eletrica && m.eletrica.comodos) || []).filter((c) => (c.piso || 0) === this.piso); if (cs.length) return cs.some((c) => c.pontos && c.pontos.length > 2 && dentroPol(x, z, c.pontos)); const ws = this._paredes(); if (!ws.length) return true; const xs = ws.flatMap((w) => [w.x1, w.x2]), zs = ws.flatMap((w) => [w.y1, w.y2]); return x > Math.min(...xs) + 0.2 && x < Math.max(...xs) - 0.2 && z > Math.min(...zs) + 0.2 && z < Math.max(...zs) - 0.2; }
    /** Ponto de parada em frente a um objeto (a "frente" local +z girada pelo ângulo do objeto). */
    frenteDe(o, dist) { const a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0), r = raioObj(o) + (dist || 0.55); return { x: o.x + Math.sin(a) * r, z: o.y + Math.cos(a) * r }; }
    alvosInspecao() {
      const m = this.mapa(), S = window.PCSim, PE = window.PrinterEngine; if (!m) return [];
      return (m.objects || []).filter((o) => Mapping.andarEfetivo(o) === this.piso && ((S && /^(desktop|notebook|impressora)$/.test(S.classeDe(o.tipo) || '')) || /rack/.test(o.tipo) || (PE && PE.ehImpressora && PE.ehImpressora(o))) && !(Mapping.alturaNoAndar(m, o) > 1.5));
    }

    // ─────────── rotinas autônomas (sorteadas quando a fila esvazia) ───────────
    sortearRotina() {
      const r = Math.random(), q = this.tarefas;
      /* [172ª] às vezes passeia por outro andar — sempre pela escada (NavegacaoAndares) */
      if (Math.random() < 0.15 && window.NavegacaoAndares) { const m = this.mapa(), outros = m ? NavegacaoAndares.alcancaveis(m, this.piso).filter((a) => a !== this.piso) : []; if (outros.length) { const alvo = sortear(outros), antes = this.piso; this.piso = alvo; const p = this.pontoDoPiso(20); this.piso = antes; if (p) { q.adicionar(Tarefas.irParaAndar(p.x, p.z, alvo, 'passeando no andar ' + alvo)).adicionar(Tarefas.ocioso(3 + Math.random() * 4)); return; } } }
      if (r < 0.45) { const p = this.pontoDoPiso(); if (p) { q.adicionar(Tarefas.irPara(p.x, p.z, 'patrulha')).adicionar(Tarefas.ocioso(3 + Math.random() * 5)); return; } }
      if (r < 0.8) { const alvos = this.alvosInspecao().filter((o) => this.caminhoLivre(this.pos.x, this.pos.z, this.frenteDe(o).x, this.frenteDe(o).z)); if (alvos.length) { const o = sortear(alvos), f = this.frenteDe(o); q.adicionar(Tarefas.irPara(f.x, f.z, 'indo inspecionar ' + (o.nome || o.tipo))).adicionar(Tarefas.olharPara(o.x, o.y)).adicionar(Tarefas.animar('observar', 3, 'INSPECTING', 'inspecionando ' + (o.nome || o.tipo))); if (Math.random() < 0.35) q.adicionar(Tarefas.falar(sortear(this.perfil.inspecao), 4)); return; } }
      if (r < 0.92) { const c = this.cantoDescanso(); if (c) { q.adicionar(Tarefas.irPara(c.x, c.z, 'indo descansar')).adicionar(Tarefas.falar(sortear(this.perfil.descanso), 3)).adicionar(Tarefas.dormir(10 + Math.random() * 15)); return; } }
      q.adicionar(Tarefas.ocioso(4 + Math.random() * 4));
    }
    /** Canto para deitar: perto de um rack, se houver; senão um ponto do piso perto de uma parede. */
    cantoDescanso() {
      const m = this.mapa(); const rack = (m && (m.objects || []).find((o) => /rack/.test(o.tipo) && Mapping.andarEfetivo(o) === this.piso));
      if (rack) { const f = this.frenteDe(rack, 0.35), lado = { x: f.x + 0.5, z: f.z }; if (this.caminhoLivre(this.pos.x, this.pos.z, lado.x, lado.z)) return lado; }
      for (let i = 0; i < 8; i++) { const p = this.pontoDoPiso(6); if (!p) break; const perto = this._paredes().some((w) => distSeg(p.x, p.z, w.x1, w.y1, w.x2, w.y2) < 0.9); if (perto) return p; }
      return this.pontoDoPiso();
    }

    // ─────────── fala (balão HTML) e som ───────────
    falar(texto, seg = 5, forcar) {
      const C = this.cfg; this.historico(texto);
      if (window.UnifiedAudioManager) try { UnifiedAudioManager.voz(this.tipo, { x: this.pos.x, y: this.pos.y + 0.4, z: this.pos.z }, this.estado === 'CELEBRATING' ? 1 : 0.6); } catch (e) { /* ignora */ }
      if (C.baloesMudos && !forcar) return;
      if (!this._balao) { const b = document.createElement('div'); b.className = 'npc-balao'; b.style.cssText = 'position:absolute;z-index:40;max-width:240px;padding:8px 11px;border-radius:12px;background:#fffdf7;color:#1f2430;font:13px/1.35 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.28);pointer-events:none;transform:translate(-50%,-100%);transition:opacity .25s;opacity:0'; (Mascote._host() || document.body).appendChild(b); this._balao = b; }
      this._balao.innerHTML = '<b style="font-size:12px;opacity:.65">' + this.perfil.icone + ' ' + esc(C.nome || this.perfil.nome) + '</b><br>' + esc(texto) + '<span style="position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-top-color:#fffdf7;border-bottom:0"></span>';
      this._balao.style.opacity = '1'; this._balaoAte = performance.now() + seg * 1000;
    }
    historico(texto) { const h = this.cfg.historico = this.cfg.historico || []; h.push({ t: Date.now(), tipo: this.tipo, texto }); if (h.length > 30) h.splice(0, h.length - 30); Mascote.salvarDepois(); }
    _balaoQuadro(cam, canvas) {
      if (!this._balao) return; const imersao = window.PCImersao && PCImersao._im;
      if (performance.now() > this._balaoAte || imersao) { this._balao.style.opacity = '0'; return; }
      const p = new (T().Vector3)(this.pos.x, this.pos.y + (this.tipo === 'urso' ? 0.68 : 0.62), this.pos.z).project(cam), r = Mascote._rel(canvas, this._balao);
      if (p.z > 1 || p.z < -1) { this._balao.style.opacity = '0'; return; }
      this._balao.style.left = Math.round(r.left + (p.x + 1) / 2 * r.width) + 'px'; this._balao.style.top = Math.round(r.top + (1 - p.y) / 2 * r.height) + 'px'; this._balao.style.opacity = '1';
    }

    // ─────────── olhar interativo (TRACKING) ───────────
    /** Gira a cabeça para o ponto 3D sob o cursor (Raycaster contra o piso) ou para a câmera, com limite de ângulo e suavização (slerp). */
    _cabecaQuadro(dt) {
      if (!this.cabeca) return; const TH = T();
      const alvo = performance.now() < this._olharAte ? this._olhar : null, livre = ['IDLE', 'TRACKING', 'INTERACTING', 'ALERT'].indexOf(this.estado) >= 0 && this._nomeAnim !== 'dormir';
      const q0 = this.cabeca.quaternion.clone(); let qAlvo;
      if (alvo && livre) {
        this.cabeca.lookAt(alvo.x, alvo.y, alvo.z); const e = new TH.Euler().setFromQuaternion(this.cabeca.quaternion, 'YXZ');
        e.y = Math.max(-1.2, Math.min(1.2, e.y)); e.x = Math.max(-0.6, Math.min(0.6, e.x)); e.z = 0; qAlvo = new TH.Quaternion().setFromEuler(e);
        this.cabeca.quaternion.copy(q0); this.cabeca.quaternion.slerp(qAlvo, Math.min(1, dt * 6));
        if (this.estado === 'IDLE') this.estado = 'TRACKING';
      } else if (this.estado === 'TRACKING') this.estado = 'IDLE';
    }
    olharPara(p, seg) { this._olhar = p; this._olharAte = performance.now() + (seg || 2) * 1000; }

    // ─────────── efeitos visuais ───────────
    celebrarEfeito() {
      const TH = T(), n = this.tipo === 'ovelha' ? 70 : 20, pos = new Float32Array(n * 3), cor = new Float32Array(n * 3), vel = [];
      const pal = [[1, 0.8, 0.2], [0.3, 0.8, 1], [1, 0.4, 0.6], [0.5, 1, 0.5]];
      for (let i = 0; i < n; i++) { pos[i * 3] = this.pos.x; pos[i * 3 + 1] = this.pos.y + 0.5; pos[i * 3 + 2] = this.pos.z; const c = sortear(pal); cor.set(c, i * 3); vel.push([(Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.4, (Math.random() - 0.5) * 1.6]); }
      const g = new TH.BufferGeometry(); g.setAttribute('position', new TH.BufferAttribute(pos, 3)); g.setAttribute('color', new TH.BufferAttribute(cor, 3));
      const pts = new TH.Points(g, new TH.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true })); pts.raycast = () => {}; pts.userData.semPick = true; pts.frustumCulled = false;
      this.engine.scene.add(pts); this._limparParticulas(); this._particulas = { pts, vel, t: 0 };
    }
    _particulasQuadro(dt) {
      const P = this._particulas; if (!P) return; P.t += dt; const a = P.pts.geometry.attributes.position;
      for (let i = 0; i < P.vel.length; i++) { P.vel[i][1] -= 3.2 * dt; a.array[i * 3] += P.vel[i][0] * dt; a.array[i * 3 + 1] = Math.max(0.02, a.array[i * 3 + 1] + P.vel[i][1] * dt); a.array[i * 3 + 2] += P.vel[i][2] * dt; }
      a.needsUpdate = true; P.pts.material.opacity = Math.max(0, 1 - P.t / 1.8); if (P.t > 1.8) this._limparParticulas();
    }
    _limparParticulas() { const P = this._particulas; if (!P) return; if (P.pts.parent) P.pts.parent.remove(P.pts); P.pts.geometry.dispose(); P.pts.material.dispose(); this._particulas = null; }
    /** Indicador sutil do local de um problema: anel pulsante no chão. */
    indicar(x, z, cor) {
      this._limparIndicador(); const TH = T(), m = new TH.Mesh(new TH.RingGeometry(0.28, 0.36, 32), new TH.MeshBasicMaterial({ color: cor || 0xf59e0b, transparent: true, opacity: 0.8, side: TH.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, (this._pisoIndicador != null ? this._pisoIndicador : this.piso) * this._H() + 0.02, z); m.raycast = () => {}; m.userData.semPick = true; m.renderOrder = 3; this.engine.scene.add(m); this._indicador = { m, t: 0, ate: performance.now() + 90000 };
    }
    _indicadorQuadro(dt) { const I = this._indicador; if (!I) return; I.t += dt; const k = 1 + 0.25 * Math.sin(I.t * 5); I.m.scale.set(k, k, k); I.m.material.opacity = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(I.t * 5)); if (performance.now() > I.ate) this._limparIndicador(); }
    _limparIndicador() { const I = this._indicador; if (!I) return; if (I.m.parent) I.m.parent.remove(I.m); I.m.geometry.dispose(); I.m.material.dispose(); this._indicador = null; }

    // ─────────── depuração (isDebugMode) / edição (isEditMode) ───────────
    _debugQuadro(cam, canvas) {
      const dbg = Mascote.isDebugMode(), edit = Mascote.isEditMode(), TH = T();
      if (!dbg && !edit) { this._limparDebug(); return; }
      if (!this._debug) { this._debug = { esfera: new TH.Mesh(new TH.SphereGeometry(1, 12, 8), new TH.MeshBasicMaterial({ color: 0x22c55e, wireframe: true, transparent: true, opacity: 0.5 })), linha: new TH.Line(new TH.BufferGeometry().setFromPoints([new TH.Vector3(), new TH.Vector3()]), new TH.LineBasicMaterial({ color: 0xf43f5e })), div: document.createElement('div') }; const D = this._debug; [D.esfera, D.linha].forEach((o) => { o.raycast = () => {}; o.userData.semPick = true; this.engine.scene.add(o); }); D.div.style.cssText = 'position:absolute;z-index:39;font:11px monospace;background:rgba(0,0,0,.7);color:#a7f3d0;padding:3px 6px;border-radius:4px;pointer-events:none;transform:translate(-50%,8px)'; (Mascote._host() || document.body).appendChild(D.div); }
      const D = this._debug; D.esfera.visible = true; D.esfera.position.copy(this.hitbox.center); D.esfera.scale.setScalar(this.hitbox.radius);
      D.linha.visible = dbg && !!this.rota; if (this.rota) { const a = D.linha.geometry.attributes.position; a.setXYZ(0, this.pos.x, 0.05, this.pos.z); a.setXYZ(1, this.rota.x, 0.05, this.rota.z); a.needsUpdate = true; }
      D.div.style.display = dbg ? 'block' : 'none';
      if (dbg) { const p = new TH.Vector3(this.pos.x, 0, this.pos.z).project(cam), r = Mascote._rel(canvas, D.div); D.div.style.left = Math.round(r.left + (p.x + 1) / 2 * r.width) + 'px'; D.div.style.top = Math.round(r.top + (1 - p.y) / 2 * r.height) + 'px'; const at = this.tarefas.atual; D.div.textContent = this.estado + ' · ' + (at ? at.rotulo : '—') + ' · fila ' + this.tarefas.fila.length + ' · anim ' + (this._nomeAnim || ''); }
    }
    _limparDebug() { const D = this._debug; if (!D) return; [D.esfera, D.linha].forEach((o) => { if (o.parent) o.parent.remove(o); o.geometry.dispose(); o.material.dispose(); }); D.div.remove(); this._debug = null; }

    // ─────────── por quadro ───────────
    quadro(dt, view, eng) {
      if (this.grupo.parent !== eng.scene) eng.scene.add(this.grupo);
      if (this.estado !== 'INTERACTING') { if (this.tarefas.vazia()) this.sortearRotina(); this.tarefas.passo(this, dt); }
      if (this.estado === 'WALKING' && this.vel < 0.03 && !(this.tarefas.atual && this.tarefas.atual.tipo === 'ir')) this.estado = 'IDLE';
      this._aplicarPos(); this.mixer.update(dt); this._cabecaQuadro(dt);
      this._particulasQuadro(dt); this._indicadorQuadro(dt);
      const cam = eng.camera3, canvas = eng.canvas || (eng.renderer && eng.renderer.domElement);   /* o motor desenha num canvas próprio (eng.canvas); o do WebGL é compartilhado e fica fora da página */ if (cam && canvas) { this._balaoQuadro(cam, canvas); this._debugQuadro(cam, canvas); }
    }
    /** Descarte rigoroso: para animações e tweens, tira da cena e libera geometrias, materiais e texturas na GPU. */
    dispose() {
      this.isCompanionActive = false; this._flutuacao(false);
      try { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.modelo); } catch (e) { /* ignora */ }
      this._limparParticulas(); this._limparIndicador(); this._limparDebug(); if (this._balao) { this._balao.remove(); this._balao = null; }
      if (this.grupo.parent) this.grupo.parent.remove(this.grupo);
      const geos = new Set(), mats = new Set(); this.grupo.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m)); });
      geos.forEach((g) => g.dispose()); mats.forEach((m) => { Object.keys(m).forEach((k) => { if (m[k] && m[k].isTexture) m[k].dispose(); }); m.dispose(); });
    }
  }
  // geometria 2D auxiliar
  function inter(ax, az, bx, bz, cx, cz, dx, dz) { const r = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(r) < 1e-9) return null; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / r, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / r; if (t < 0 || t > 1 || u < 0 || u > 1) return null; return { t, x: ax + (bx - ax) * t, z: az + (bz - az) * t }; }
  function distSeg(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
  function dentroPol(x, z, p) { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const xi = +p[i][0], zi = +p[i][1], xj = +p[j][0], zj = +p[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) d = !d; } return d; }
  function raioObj(o) { const pf = (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[o.tipo]) || {}, w = +o.largura || pf.w || 0.5, d = +o.profundidade || pf.d || 0.5; return Math.min(1.5, Math.max(w, d) / 2); }

  // ───────────────────────── gerenciador (estado global, gatilhos, monitor de bem-estar) ─────────────────────────
  const Mascote = {
    PERFIS, ACESSORIOS, INTENSIDADE, TaskQueue, Tarefas, FriendlyCompanionNPC, BD,
    cfg: { ativo: true, tipo: 'ovelha', cor: null, acessorio: 'nenhum', intensidade: 'media', baloesMudos: false, afeicao: 0, historico: [], posicoes: {}, nome: '' },
    npc: null, _carregado: false,
    mon: { cliques: [], ultimaAcao: Date.now(), inicioSessao: Date.now(), chamados: [], ultimoAviso: 0, ultimaConversa: Date.now(), redeOk: true, saudou: false },
    get isCompanionActive() { return !!this.cfg.ativo; },
    /** Contêiner do 3D (os balões ficam dentro dele, como as etiquetas de texto) e o retângulo do canvas relativo ao pai do elemento. */
    _host() { return window.View3D && View3D._container; },
    _rel(canvas, el) { const r = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329(canvas)) || canvas.getBoundingClientRect()),   /* [329ª] caixa real da imagem (resolução personalizada) */ pai = el && el.offsetParent, o = pai ? pai.getBoundingClientRect() : { left: 0, top: 0 }; return { left: r.left - o.left + (pai ? pai.scrollLeft : 0), top: r.top - o.top + (pai ? pai.scrollTop : 0), width: r.width, height: r.height }; },
    isEditMode() { return !!(window.View3D && View3D._modelarObjetosHabilitado); },
    isDebugMode() { return !!(window.InfraTipos && InfraTipos.debug && InfraTipos.debug()); },
    carregar() { if (this._carregando) return this._carregando; this._carregando = BD.ler('npc').then((v) => { if (v) Object.assign(this.cfg, v); this._carregado = true; }); return this._carregando; },
    salvarDepois() { clearTimeout(this._tS); this._tS = setTimeout(() => { BD.gravar('npc', JSON.parse(JSON.stringify(this.cfg))); }, 800); },
    definir(patch) {
      const antes = { tipo: this.cfg.tipo, cor: this.cfg.cor, acessorio: this.cfg.acessorio, ativo: this.cfg.ativo }; Object.assign(this.cfg, patch || {}); this.salvarDepois();
      if (this.npc && (antes.tipo !== this.cfg.tipo || antes.cor !== this.cfg.cor || antes.acessorio !== this.cfg.acessorio || !this.cfg.ativo)) this.desmontar();
      if (antes.tipo !== this.cfg.tipo) this.cfg.cor = null;
    },
    desmontar() { if (!this.npc) return; this._guardarPos(); this.npc.dispose(); this.npc = null; },
    _guardarPos() { const n = this.npc, m = n && n.mapa(); if (!n || !m) return; if (n._naEscada) return; this.cfg.posicoes[m.id] = { x: +n.pos.x.toFixed(2), z: +n.pos.z.toFixed(2), rumo: +n.rumo.toFixed(2), piso: n.piso || 0 }; this.salvarDepois(); },
    /** Cria o personagem no 3D (posição salva neste mapa, ou um ponto livre perto da câmera). */
    montar(eng) {
      const NPC = new FriendlyCompanionNPC(eng, this.cfg); this.npc = NPC; const m = NPC.mapa(), sp = m && this.cfg.posicoes[m.id];
      if (sp) NPC.colocar(sp.x, sp.z, sp.rumo, sp.piso || 0);
      else {   // sem posição salva: na frente da câmera, se for piso válido; senão um ponto livre de um cômodo
        const c = eng.camera3.position, dir = new (T().Vector3)(); eng.camera3.getWorldDirection(dir); dir.y = 0; dir.normalize(); NPC.colocar(c.x, c.z, Math.atan2(-dir.x, -dir.z)); const p = NPC.pontoAntesDaParede(c.x + dir.x * 2.2, c.z + dir.z * 2.2);
        if (NPC.noPiso(p.x, p.z)) NPC.colocar(p.x, p.z); else { const ws = NPC._paredes(); if (ws.length) { NPC.colocar(ws.reduce((a, w) => a + w.x1 + w.x2, 0) / (2 * ws.length), ws.reduce((a, w) => a + w.y1 + w.y2, 0) / (2 * ws.length)); } const q = NPC.pontoDoPiso(30); if (q) NPC.colocar(q.x, q.z); }
      }
      this._mapaId = m && m.id;
      if (!this.mon.saudou) { this.mon.saudou = true; NPC.tarefas.adicionar(Tarefas.animar('acenar', 2, 'IDLE', 'acenando')); NPC.tarefas.adicionar(Tarefas.falar(sortear(NPC.perfil.saudacao), 5)); }
    },
    quadro(dt, view, eng) {
      if (!this._carregado) { this.carregar(); return; }
      if (!this.cfg.ativo || !eng || !eng.scene || !eng.camera3) { if (this.npc) this.desmontar(); return; }
      const m = view._map; if (this.npc && m && m.id !== this._mapaId) this.desmontar();
      if (!this.npc) this.montar(eng);
      if (this.npc.engine !== eng) { this.desmontar(); this.montar(eng); }
      const agora = performance.now(); dt = this._tAnt ? Math.min(0.5, (agora - this._tAnt) / 1000) : 0.016; this._tAnt = agora;   /* relógio real (o delta do 3D tem teto de 0,05 s): em máquinas lentas as rotinas não ficam em câmera lenta */
      this.npc.quadro(dt, view, eng);
      this._tPos = (this._tPos || 0) + dt; if (this._tPos > 5) { this._tPos = 0; this._guardarPos(); this._monitor(); this._falhas(m); }
    },
    // ── monitor de bem-estar (STRESS_RELIEF) ──
    _monitor() {
      const L = INTENSIDADE[this.cfg.intensidade], n = this.npc; if (!L || !n || n.estado === 'INTERACTING' || n.estado === 'ALERT' || n.estado === 'CELEBRATING') return;
      const agora = Date.now(), M = this.mon; M.cliques = M.cliques.filter((t) => agora - t < 120000); M.chamados = M.chamados.filter((t) => agora - t < 600000);
      if (agora - M.ultimaAcao > 300000) M.inicioSessao = agora;   // pausa de 5 min zera a sessão contínua
      const sessaoMin = (agora - M.inicioSessao) / 60000, motivo = M.cliques.length >= L.cliques ? 'cliques' : M.chamados.length >= L.chamados ? 'erros' : sessaoMin >= L.sessaoMin ? 'sessao' : null;
      if (motivo && agora - M.ultimoAviso > L.intervaloMin * 60000) { M.ultimoAviso = agora; if (motivo === 'sessao') M.inicioSessao = agora; M.cliques = []; this.aliviar(motivo); return; }
      if (agora - M.ultimaConversa > L.conversaMin * 60000 && Math.random() < 0.3) { M.ultimaConversa = agora; n.tarefas.adicionar(Tarefas.falar(sortear(n.perfil.conversa), 5)); }
    },
    /** STRESS_RELIEF: vem até perto da câmera, olha para o usuário e fala uma mensagem acolhedora / lembrete de saúde. */
    aliviar(motivo) {
      const n = this.npc; if (!n) return; const eng = n.engine, c = eng.camera3.position, dir = new (T().Vector3)(); eng.camera3.getWorldDirection(dir); dir.y = 0; dir.normalize();
      const alvo = n.pontoAntesDaParede(c.x + dir.x * 1.6, c.z + dir.z * 1.6), texto = sortear(n.perfil.bemEstar);
      n.tarefas.interromper(Object.assign(Tarefas.irPara(alvo.x, alvo.z, 'indo te lembrar de uma pausa'), { limite: 12 }));
      n.tarefas.adicionar(Tarefas.olharPara(c.x, c.z)).adicionar({ tipo: 'alivio', rotulo: 'bem-estar (' + motivo + ')', limite: 8, iniciar(nn) { nn.estado = 'STRESS_RELIEF'; nn.tocar('lembrar'); nn.olharPara({ x: c.x, y: c.y, z: c.z }, 6); nn.falar(texto, 8); }, passo() { return this.t > 6; }, fim(nn) { nn.estado = 'IDLE'; } });
    },
    // ── gatilhos do cenário ──
    aoChamado(c) {
      const n = this.npc; if (!n || !c) return; this.mon.chamados.push(Date.now());
      const graves = /^(sobrecarga|caboPcRede|desequilibrio|nobreak|atolamento|calor)$/; if (!graves.test(c.tipo)) return;
      const p = this.posAlvo(c.alvoId); n.estado = 'ALERT';
      n.tarefas.interromper(Tarefas.animar('preocupar', 1.2, 'ALERT', 'preocupado', true));
      n.tarefas.adicionar(Tarefas.falar(sortear(n.perfil.alerta) + (c.titulo ? ' (' + c.titulo + ')' : ''), 5));
      if (p) { const m = n.mapa(), o = m && (m.objects || []).find((x) => x.id === c.alvoId), pisoAlvo = o ? (o.piso || 0) : n.piso; n._pisoIndicador = pisoAlvo; n.indicar(p.x, p.z, 0xef4444); n._pisoIndicador = null; const r = (o ? raioObj(o) : 0) + 0.5, dx = n.pos.x - p.x, dz = n.pos.z - p.z, dd = Math.hypot(dx, dz) || 1, f = pisoAlvo === n.piso ? n.pontoAntesDaParede(p.x + dx / dd * r, p.z + dz / dd * r) : { x: p.x + dx / dd * r, z: p.z + dz / dd * r };   /* para do lado do objeto que está virado para o mascote; [172ª] em outro andar vai pela escada */ n.tarefas.adicionar(pisoAlvo === n.piso ? Object.assign(Tarefas.irPara(f.x, f.z, 'indo até o problema'), { limite: 30 }) : Tarefas.irParaAndar(f.x, f.z, pisoAlvo, 'indo até o problema')).adicionar(Tarefas.olharPara(p.x, p.z)).adicionar(Tarefas.animar('observar', 3, 'ALERT', 'apontando o problema', true)); }
      n.tarefas.adicionar({ tipo: 'fimAlerta', rotulo: '', passo(nn) { nn.estado = 'IDLE'; return true; } });
    },
    aoResolver(c) {
      const n = this.npc; if (!n) return; n._limparIndicador(); this.cfg.afeicao = (this.cfg.afeicao || 0) + 1; this.salvarDepois();
      const ovelha = n.tipo === 'ovelha';
      n.tarefas.interromper({ tipo: 'celebrar', rotulo: 'celebrando', limite: 4, iniciar(nn) { nn.estado = 'CELEBRATING'; nn.tocar(ovelha ? 'celebrar' : 'acenar'); if (ovelha) nn.celebrarEfeito(); nn.falar(sortear(nn.perfil.celebrar) + (c && c.id ? ' (' + c.id + ')' : ''), 5); const cam = nn.engine.camera3.position; nn.olharPara({ x: cam.x, y: cam.y, z: cam.z }, 3); }, passo() { return this.t > (ovelha ? 2.2 : 2); }, fim(nn) { nn.estado = 'IDLE'; nn.tocar('idle'); } });
    },
    posAlvo(id) { const m = this.npc && this.npc.mapa(); if (!m || !id) return null; const o = (m.objects || []).find((x) => x.id === id); if (o) return { x: +o.x, z: +o.y }; const c = ((m.eletrica && m.eletrica.comodos) || []).find((x) => x.id === id); if (c && c.pontos && c.pontos.length) { const xs = c.pontos.map((p) => +p[0]), zs = c.pontos.map((p) => +p[1]); return { x: xs.reduce((a, b) => a + b, 0) / xs.length, z: zs.reduce((a, b) => a + b, 0) / zs.length }; } return null; },
    /** Apagão geral (queda da concessionária): expressão de preocupação. */
    _falhas(m) {
      const PC = window.PowerContinuity, n = this.npc; if (!PC || !m || !n || !PC.redeOk) return; const ok = PC.redeOk(m);
      if (this.mon.redeOk && !ok) { n.tarefas.interromper(Tarefas.animar('preocupar', 1.2, 'ALERT', 'preocupado com o apagão')); n.tarefas.adicionar(Tarefas.falar(n.tipo === 'ovelha' ? 'Oh não, apagão! Precisamos resolver isso! 😟' : 'Queda de energia geral. Vamos ver o que o no-break está segurando.', 5)); n.tarefas.adicionar({ tipo: 'fimAlerta', rotulo: '', passo(nn) { nn.estado = 'IDLE'; return true; } }); }
      this.mon.redeOk = ok;
    },
    // ── clique no personagem (esfera própria; nunca durante desenho/ferramentas) ──
    _ocupado() { const v = window.View3D; return !!((v && v._buildTool) || (window.PCSim3D && PCSim3D._mao) || (window.ODRedeAntipassaros && ODRedeAntipassaros.modoAtivo()) /* [253ª] colocando ganchos da rede anti-pássaros */ || (window.PCImersao && PCImersao._im)); },
    _raioDoEvento(e) {
      const v = window.View3D, eng = v && v._engine, n = this.npc; if (!eng || !n || !eng.camera3) return null;
      const cv = eng.canvas || (eng.renderer && eng.renderer.domElement); if (!cv) return null; const r = ((v._caixaImagem3D329 && v._caixaImagem3D329()) || cv.getBoundingClientRect()), lock = !!document.pointerLockElement;   /* [380ª] caixa real da imagem (com "Caber", as barras pretas ficam fora) */
      const ndc = lock ? new (T().Vector2)(0, 0) : new (T().Vector2)((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      if (!lock && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) return null;
      const rc = new (T().Raycaster)(); rc.setFromCamera(ndc, eng.camera3); return rc;
    },
    _clique(e) {
      /* [375ª D] "Se tiver alguma janela aberta e der um clique nela, o clique está sendo pego, também, pelo mascote, caso ele esteja atrás" — CAUSA:
         a escuta é do documento inteiro e só deixava passar botões e campos; um clique em qualquer outra parte de uma janela (texto, rótulo de
         caixa, fundo) virava um raio na cena — e o preventDefault ainda anulava o clique do rótulo. Agora só vale clique no próprio desenho do 3D. */
      { const t = e.target, V = window.View3D, c = V && V._container; if (!t || t.tagName !== 'CANVAS' || !c || !c.contains(t) || t.closest('.pc-flutuante,.modal-sheet,[class*="janela"]')) return; }
      if (!this.npc || this._ocupado() || (e.target && e.target.closest && e.target.closest('button,input,select,textarea,.pc-flutuante,.npc-menu'))) return;
      const rc = this._raioDoEvento(e); if (!rc) return; const p = rc.ray.intersectSphere(this.npc.hitbox, new (T().Vector3)());
      if (!p || p.distanceTo(rc.ray.origin) > 12) return;
      e.stopPropagation(); e.preventDefault(); this.interagir(e);
    },
    _mover(e) {
      const n = this.npc; this.mon.ultimaAcao = Date.now(); if (!n) return; const rc = this._raioDoEvento(e); if (!rc) return;
      const piso = new (T().Plane)(new (T().Vector3)(0, 1, 0), -((this.npc && this.npc.piso) || 0) * ((this.npc && this.npc._H()) || 2.8)), p = new (T().Vector3)();
      const alvo = rc.ray.intersectPlane(piso, p) && p.distanceTo(rc.ray.origin) < 30 ? p : rc.ray.origin.clone().addScaledVector(rc.ray.direction, 3);
      n.olharPara({ x: alvo.x, y: Math.max(0.2, alvo.y), z: alvo.z }, 2);
    },
    /** Menu rápido ao clicar: para, vira para a câmera e oferece interações. */
    interagir(e) {
      const n = this.npc; if (!n) return; if (document.pointerLockElement) try { document.exitPointerLock(); } catch (er) { /* ignora */ }
      n.tarefas.interromper(null); n.vel = 0; n.estado = 'INTERACTING'; n.tocar('idle'); const cam = n.engine.camera3.position;
      n.rumo = Math.atan2(cam.x - n.pos.x, cam.z - n.pos.z); n.olharPara({ x: cam.x, y: cam.y, z: cam.z }, 30);
      if (n._nomeAnim === 'dormir' || n.estado === 'RESTING') n.falar(sortear(n.perfil.acordar), 3);
      document.querySelectorAll('.npc-menu').forEach((x) => x.remove());
      const P = n.perfil, menu = document.createElement('div'); menu.className = 'npc-menu pc-flutuante';
      menu.style.cssText = 'position:fixed;z-index:100000;min-width:210px;padding:6px;border-radius:10px;background:var(--bg-elev,#1f2430);color:var(--fg,#e5e7eb);box-shadow:0 8px 26px rgba(0,0,0,.4);font:13px system-ui,sans-serif';
      const x = Math.min(window.innerWidth - 230, Math.max(10, (e && e.clientX) || window.innerWidth / 2)), y = Math.min(window.innerHeight - 300, Math.max(10, (e && e.clientY) || window.innerHeight / 2));
      menu.style.left = x + 'px'; menu.style.top = y + 'px';
      const ops = [['conversar', '💬 Conversar'], ['carinho', P.icone + ' Fazer carinho'], ['problema', '🎯 Onde tem problema?'], ['descansar', '😴 Vá descansar'], ['trocar', '🔄 Trocar para ' + (n.tipo === 'ovelha' ? 'o Urso 🧸' : 'a Ovelha 🐑')], ['baloes', this.cfg.baloesMudos ? '💬 Mostrar balões' : '🔇 Silenciar balões'], ['ajustes', '⚙️ Ajustes do mascote'], ['desligar', '⏻ Desligar o mascote'], ['fechar', '✕ Fechar']];
      menu.innerHTML = '<div style="padding:4px 8px 6px;opacity:.7;font-size:12px">' + P.icone + ' ' + esc(this.cfg.nome || P.nome) + ' · afeição ' + (this.cfg.afeicao || 0) + '</div>' + ops.map(([k, r]) => '<div data-k="' + k + '" style="padding:6px 8px;border-radius:6px;cursor:pointer" onmouseover="this.style.background=\'rgba(127,127,127,.18)\'" onmouseout="this.style.background=\'\'">' + r + '</div>').join('');
      document.body.appendChild(menu);
      const fechar = () => { menu.remove(); if (this.npc && this.npc.estado === 'INTERACTING') { this.npc.estado = 'IDLE'; this.npc._olharAte = 0; } document.removeEventListener('mousedown', fora, true); };
      const fora = (ev) => { if (!menu.contains(ev.target)) fechar(); }; setTimeout(() => document.addEventListener('mousedown', fora, true), 50);
      menu.querySelectorAll('[data-k]').forEach((d) => { d.onclick = (ev) => { ev.stopPropagation(); const k = d.dataset.k; fechar(); this.acao(k); }; });
    },
    acao(k) {
      const n = this.npc; if (!n && k !== 'ajustes') return;
      if (k === 'conversar') { this.cfg.afeicao = (this.cfg.afeicao || 0) + 1; n.falar(sortear(n.perfil.conversa), 6, true); n.tocar('lembrar'); }
      else if (k === 'carinho') { this.cfg.afeicao = (this.cfg.afeicao || 0) + 2; n.tocar(n.tipo === 'ovelha' ? 'celebrar' : 'acenar'); n.falar(n.tipo === 'ovelha' ? 'Bééé! Que carinho bom! 💛' : 'Obrigado. Isso ajuda a recarregar.', 4, true); if (n.tipo === 'ovelha') n.celebrarEfeito(); }
      else if (k === 'problema') { const TE = window.TroubleshootingEngine, m = n.mapa(), ab = TE && m ? TE.abertos(m) : []; if (!ab.length) n.falar(n.tipo === 'ovelha' ? 'Nenhum chamado aberto! Tudo tranquilo por aqui. 🌼' : 'Nenhum chamado aberto no momento.', 4, true); else this.aoChamado(Object.assign({}, ab[0], { tipo: ab[0].tipo })); }
      else if (k === 'descansar') { const c = n.cantoDescanso(); n.tarefas.interromper(null); if (c) n.tarefas.adicionar(Tarefas.irPara(c.x, c.z, 'indo descansar')); n.tarefas.adicionar(Tarefas.dormir(25)); }
      else if (k === 'trocar') this.definir({ tipo: n.tipo === 'ovelha' ? 'urso' : 'ovelha' });
      else if (k === 'baloes') { this.definir({ baloesMudos: !this.cfg.baloesMudos }); if (!this.cfg.baloesMudos && this.npc) this.npc.falar('Balões de volta!', 3); }
      else if (k === 'ajustes') Painel.abrir();
      else if (k === 'desligar') this.definir({ ativo: false });
      this.salvarDepois();
    },
  };

  // ───────────────────────── painel 🐑 Mascote ─────────────────────────
  const Painel = {
    abrir() { if (!window.InfraUI) return; Mascote.carregar().then(() => { this._p = InfraUI.painel('npc-painel', '🐑 Mascote assistente', { largura: 400 }); this.render(); }); },
    render() {
      const c = this._p.corpo, C = Mascote.cfg, P = PERFIS[C.tipo === 'urso' ? 'urso' : 'ovelha'], cor = C.cor || P.corPadrao;
      c.innerHTML = `<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="np-on" ${C.ativo ? 'checked' : ''}> Mascote ativo no 3D</label>
        <div style="display:flex;gap:8px;margin:10px 0">${Object.keys(PERFIS).map((k) => `<button type="button" class="btn sm ${C.tipo === k ? '' : 'secondary'}" data-tipo="${k}" style="flex:1">${PERFIS[k].icone} ${PERFIS[k].nome}</button>`).join('')}</div>
        <p style="font-size:12px;opacity:.75;margin:0 0 8px">${C.tipo === 'urso' ? 'Urso: feição neutra, frases realistas sobre trabalho e rotina, sem excesso de piadas; acena discretamente quando você resolve um chamado.' : 'Ovelha: expressiva e acolhedora, reforço positivo e piadas leves; comemora com festa quando você resolve um chamado.'}</p>
        <label style="display:flex;gap:8px;align-items:center;margin:4px 0">Nome <input type="text" id="np-nome" maxlength="20" placeholder="${esc(P.nome)}" value="${esc(C.nome || '')}" style="flex:1"></label>
        <label style="display:flex;gap:8px;align-items:center;margin:4px 0">Cor <select id="np-cor" style="flex:1">${Object.keys(P.cores).map((h) => `<option value="${h}" ${h === cor ? 'selected' : ''}>${P.cores[h]}</option>`).join('')}</select></label>
        <label style="display:flex;gap:8px;align-items:center;margin:4px 0">Acessório <select id="np-ac" style="flex:1">${Object.keys(ACESSORIOS).map((k) => `<option value="${k}" ${k === C.acessorio ? 'selected' : ''}>${ACESSORIOS[k]}</option>`).join('')}</select></label>
        <label style="display:flex;gap:8px;align-items:center;margin:4px 0">Lembretes de bem-estar <select id="np-int" style="flex:1">${[['desligado', 'Desligados'], ['baixa', 'Poucos'], ['media', 'Normais'], ['alta', 'Frequentes']].map(([k, r]) => `<option value="${k}" ${k === C.intensidade ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" id="np-bal" ${C.baloesMudos ? 'checked' : ''}> Silenciar balões de fala (o mascote continua andando)</label>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm secondary" id="np-chamar">📍 Chamar para perto</button><button type="button" class="btn sm secondary" id="np-falar">💬 Dizer algo</button></div>
        <p style="font-size:12px;opacity:.8;margin:10px 0 4px">Afeição: <b>${C.afeicao || 0}</b> · Clique no mascote no 3D para conversar. Ele nunca atrapalha cliques enquanto você desenha ou segura algo.</p>
        <details><summary style="cursor:pointer;font-size:12px">Últimas falas</summary><div style="font-size:12px;max-height:140px;overflow:auto">${(C.historico || []).slice(-10).reverse().map((h) => `<div style="margin:3px 0"><span style="opacity:.6">${new Date(h.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} ${PERFIS[h.tipo] ? PERFIS[h.tipo].icone : ''}</span> ${esc(h.texto)}</div>`).join('') || '<i>nenhuma ainda</i>'}</div></details>`;
      const q = (s) => c.querySelector(s), re = () => this.render();
      q('#np-on').onchange = (e) => { Mascote.definir({ ativo: e.target.checked }); };
      c.querySelectorAll('[data-tipo]').forEach((b) => { b.onclick = () => { Mascote.definir({ tipo: b.dataset.tipo }); re(); }; });
      q('#np-nome').onchange = (e) => Mascote.definir({ nome: e.target.value.trim() });
      q('#np-cor').onchange = (e) => Mascote.definir({ cor: e.target.value });
      q('#np-ac').onchange = (e) => Mascote.definir({ acessorio: e.target.value });
      q('#np-int').onchange = (e) => Mascote.definir({ intensidade: e.target.value });
      q('#np-bal').onchange = (e) => Mascote.definir({ baloesMudos: e.target.checked });
      q('#np-chamar').onclick = () => { const n = Mascote.npc; if (!n) { InfraUI.toast('Abra o "Ver em 3D" com o mascote ativo.', 'error'); return; } const cam = n.engine.camera3.position, dir = new (T().Vector3)(); n.engine.camera3.getWorldDirection(dir); dir.y = 0; dir.normalize(); const a = n.pontoAntesDaParede(cam.x + dir.x * 1.5, cam.z + dir.z * 1.5); n.tarefas.interromper(Tarefas.irPara(a.x, a.z, 'vindo até você')); n.tarefas.adicionar(Tarefas.olharPara(cam.x, cam.z)).adicionar(Tarefas.falar(n.tipo === 'ovelha' ? 'Cheguei! 🐑' : 'Estou aqui.', 3)); };
      q('#np-falar').onclick = () => { const n = Mascote.npc; if (n) n.falar(sortear(n.perfil.conversa), 6, true); };
    },
  };
  Mascote.Painel = Painel;
  window.FriendlyCompanionNPC = Mascote;

  // ───────────────────────── ligações ─────────────────────────
  Mascote.carregar();
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => Mascote.quadro(dt, view, eng));
  if (window.TimeManager) { TimeManager.on('onTicket', (d) => { try { Mascote.aoChamado(d && d.chamado); } catch (e) { console.warn('[Mascote]', e); } }); TimeManager.on('onTicketResolved', (d) => { try { Mascote.aoResolver(d && d.chamado); } catch (e) { console.warn('[Mascote]', e); } }); }
  document.addEventListener('click', (e) => Mascote._clique(e), true);
  document.addEventListener('pointerdown', (e) => { if (e.target && e.target.tagName === 'CANVAS') Mascote.mon.cliques.push(Date.now()); Mascote.mon.ultimaAcao = Date.now(); }, true);
  document.addEventListener('mousemove', (e) => { if (e.target && e.target.tagName === 'CANVAS') Mascote._mover(e); }, { passive: true });
  document.addEventListener('keydown', () => { Mascote.mon.ultimaAcao = Date.now(); }, true);
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-mascote'); if (b) { e.stopPropagation(); Painel.abrir(); } }, true);
})();
