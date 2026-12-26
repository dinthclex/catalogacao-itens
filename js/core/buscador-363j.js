/* =====================================================================================================================
 * js/core/buscador-363j.js — [363ª rodada, lote J] BUSCADOR DOS PCs SIMULADOS: TODA A DOCUMENTAÇÃO PESQUISÁVEL, VÁRIAS RESPOSTAS E
 * "BUSCA AVANÇADA" (window.BuscadorDocs363).
 *
 * Pedido (verbatim): "Sobre o sistema simulado de PCs, deve ser possível fazer a pergunta no buscador: 'Por que os objetos estão como caixa'.
 * A resposta é sobre alguma configuração nas 'configurações 3D'. Veja o que é e coloque como resposta. Deve ser capaz de entender variações
 * dessa pergunta. Torne mais robusto o buscador, com uma pequena rede neural ou linguagem natural. Pesquise como poder implementar isso de
 * forma simplificada e que não consuma muito processamento. Neste caso (do muito processamento), deve ter uma opção de 'busca avançada' [...]
 * Tudo que estiver na documentação deve poder ser pesquisável pelo buscador. [...] Cuidando para não dar respostas erradas, no máximo
 * apresentando diversas respostas para uma mesma pesquisa."
 *
 * Causa: o buscador da 233ª (js/core/SearchEngineInterpreter.js) só conhecia ~45 intenções escritas à mão (3 frases de exemplo cada): uma
 * pergunta fora delas caía em "Não compreendi totalmente" — e nenhuma falava de LOD/caixas. A documentação (changelog, fichas dos objetos,
 * descrições das configurações, pesquisas em .md) não era consultada.
 *
 * O que faz:
 *  • ÍNDICE de trechos (montado uma vez, na primeira busca): perguntas frequentes (PERGUNTAS, abaixo — com a das caixas), o changelog inteiro
 *    (uma entrada por versão), as fichas de todos os objetos (ObjDocs), as descrições das opções das Configurações 2D/3D e as dicas dos botões
 *    e os .md de assets/docs e assets/pesquisas (js/core/buscador-docs-dados-363j.js, gerado, carregado sob demanda).
 *  • LINGUAGEM NATURAL leve: sem acentos, palavras vazias fora, SINÔNIMOS por grupo ("bloco", "cubo", "quadrado", "lowpoly" → caixa;
 *    "móveis", "coisas", "itens" → objeto; "travando", "lento", "fps" → desempenho…), RADICAL (sufixos do português: "simplificados" →
 *    "simplific") e tolerância a erro de digitação (Levenshtein do SearchEngineInterpreter, só para palavras ≥ 5 letras).
 *  • RANKING BM25 (k1 = 1,2, b = 0,75; o título vale 2×) — a mesma fórmula do Lucene/Elasticsearch; custo de poucos ms para ~6 mil trechos.
 *  • COBERTURA: quanto (pelo IDF) das palavras da pergunta está no trecho. Um trecho só vira "resposta" com cobertura ≥ 50 %; a principal
 *    só é afirmada quando ela se destaca da segunda; senão aparecem VÁRIAS respostas possíveis (nunca uma certeza falsa).
 *  • BUSCA AVANÇADA (caixa "Busca avançada" no buscador — mais processamento, mais certeira):
 *      – vetores de n-gramas de letras (3-gramas com hashing em 2048 posições, cosseno) — pegam variações e palavras parecidas;
 *      – fusão dos dois rankings (Reciprocal Rank Fusion, k = 60) e expansão da pergunta com os termos dos 3 melhores trechos (Rocchio);
 *      – uma REDE NEURAL PEQUENA (1 camada, softmax sobre as perguntas frequentes e as intenções do buscador) treinada no próprio navegador
 *        com as frases de exemplo e variações — ~30 ms de treino uma vez; vota na intenção;
 *      – resposta "humanizada": as frases mais relevantes de cada trecho, não o trecho inteiro.
 *  • SearchEngineInterpreter.responder chama complementar(): a intenção dele continua valendo (comandos, diagnóstico, notícias…); se a
 *    pergunta casar melhor com uma pergunta frequente ou ele não entendeu, a resposta vem da documentação, com as fontes.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.BuscadorDocs363) return;
  const SEI = () => window.SearchEngineInterpreter;
  const CHAVE_AV = 'buscador363j.avancada';

  /* ─────────────────────────── perguntas frequentes (respostas curadas) ─────────────────────────── */
  const PERGUNTAS = [
    { id: 'caixas', t: 'Por que os objetos estão como caixa?', onde: 'Ver em 3D › ⚙️ Configurações 3D › 📉 Nível de detalhe dos objetos (LOD), ⚡ Modo leve e 🎯 Campos adaptativos',
      ex: ['por que os objetos estao como caixa', 'objetos viraram caixas', 'por que os moveis aparecem como blocos', 'tudo virou cubo no 3d', 'objetos sem detalhe parecem caixas', 'por que o computador esta quadrado', 'gabinete monitor teclado como caixa', 'objetos simplificados lowpoly', 'como tirar as caixas dos objetos', 'objetos ficam se transformando em caixa', 'por que os itens estao em bloco'],
      x: 'Os objetos aparecem como caixas por causa das otimizações de desempenho do Ver em 3D. Confira nas Configurações 3D: (1) 📉 Nível de detalhe dos objetos (LOD) — os tipos da lista (padrão: gabinete, monitor, teclado, mouse e impressora) já nascem simplificados; a barra de cada tipo vai de 0 % (original) a 100 % (caixa). Baixe a barra, tire o tipo da lista ou desligue a seção inteira. O objeto ganha o detalhe ao clicar/E nele, editá-lo, entrar nele ou acessar o PC. (2) ⚡ Modo leve (mapas grandes) — transforma todos os móveis em caixas fora de um anel de 6 m e liga sozinho em mapas com mais de 6 000 objetos; desligue ou use "↩️ Voltar ao que era". (3) 🎯 Campos adaptativos — a Malha Adaptativa e o LOD dos objetos pequenos baixam o detalhe quando o FPS cai; "⛔ Nada muda sozinho" impede isso. (4) Um cartão do ⚡ Desempenho (ex.: "cenário grande") liga o LOD; escolher a melhor qualidade devolve os detalhes na hora.' },
    { id: 'modo-leve', t: 'O que é o Modo leve?', onde: 'Configurações 3D › ⚡ Modo leve (mapas grandes)',
      ex: ['o que e o modo leve', 'como desligar o modo leve', 'modo leve ligou sozinho', 'mapa grande muito pesado', 'aviso modo leve ligado'],
      x: 'O ⚡ Modo leve (Configurações 3D) liga de uma vez as otimizações para mapas grandes: distância de renderização curta (10 m), corte por setores/chunks, sem sombras e sem texturas, pixel ratio 0,75, móveis como caixas fora do anel de 6 m, materiais simples e scripts só perto. Liga sozinho em mapas com mais de 6 000 objetos (dá para mudar o limite) e guarda o que era: "↩️ Voltar ao que era" desfaz.' },
    { id: 'adaptativos', t: 'O que são os campos adaptativos?', onde: 'Configurações 3D › 🎯 Campos adaptativos',
      ex: ['o que sao campos adaptativos', 'resolucao fica mudando sozinha', 'qualidade muda sozinha', 'como parar de mudar a resolucao', 'resolucao baixa sozinha', 'nada muda sozinho'],
      x: 'Os 🎯 Campos adaptativos (Configurações 3D) baixam a qualidade quando o FPS cai: resolução, LOD, sombras, luzes, distância, Malha Adaptativa, vidro, espelhos e metais, na ordem da lista (arraste para mudar a prioridade). "⛔ Nada muda sozinho" (padrão) desliga todos de verdade, mesmo os que um cartão de desempenho ligou. A resolução tem um piso configurável (padrão 500 × 300).' },
    { id: 'lento', t: 'O Ver em 3D está lento ou travando', onde: 'Ver em 3D › ⚡ Desempenho e Configurações 3D',
      ex: ['o 3d esta lento', 'esta travando muito', 'como melhorar o fps', 'mapa pesado engasgando', 'como deixar mais rapido', 'fps baixo'],
      x: 'Para o 3D ficar mais leve: botão ⚡ Desempenho (cartões prontos e a resolução), ⚡ Modo leve nas Configurações 3D para mapas grandes, distância de renderização menor, sombras e texturas desligadas, e o 📉 LOD nos tipos com muitas peças (gabinetes). O F8 mostra FPS, objetos e chamadas de desenho; o 🎥 Medir do Modo leve compara as opções no seu PC.' },
    { id: 'sumindo', t: 'Objetos somem ou aparecem aos poucos', onde: 'Configurações 3D › distância de renderização, setores/chunks e montagem em segundo plano',
      ex: ['objetos somem de longe', 'coisas desaparecendo no 3d', 'objetos aparecem aos poucos', 'por que some o andar', 'objetos sumindo quando ando'],
      x: 'O que fica além da distância de renderização (ou fora dos setores/chunks ativos) não é desenhado, e a montagem em segundo plano monta os objetos aos poucos quando você chega perto. Aumente a distância de renderização e o plano de corte nas Configurações 3D, ou desligue o Modo leve, que reduz a distância para 10 m.' },
    { id: 'sombras', t: 'Sombras e texturas não aparecem', onde: 'Configurações 3D › Sombras / Texturas',
      ex: ['sem sombra no 3d', 'por que nao tem textura', 'objetos sem textura', 'ligar sombras'],
      x: 'Sombras e texturas são desligadas pelo Modo leve, pelo Modo simples e por alguns cartões do ⚡ Desempenho. Ligue-as nas Configurações 3D (ou "↩️ Voltar ao que era", se o Modo leve ligou sozinho).' },
    { id: 'pc-internet', t: 'Computador sem internet', onde: 'Painel do PC › Rede; mapa: cabo até o switch',
      ex: ['computador sem internet', 'pc nao conecta na rede', 'sem rede no pc simulado'],
      x: 'O PC precisa de cabo de rede até uma tomada de rede/patch panel e daí até um switch ligado, com uplink até o roteador/firewall; IP por DHCP ou fixo na mesma faixa. Pergunte "por que o computador do andar N está sem internet" para o diagnóstico do mapa.' },
    { id: 'terminal', t: 'Comandos do terminal dos PCs simulados', onde: 'PC simulado › ⌨️ Terminal',
      ex: ['quais comandos o terminal aceita', 'comandos do prompt', 'como mudar de pasta no terminal', 'cd nao funciona', 'help do terminal'],
      x: 'No Terminal do Vitral OS, HELP lista os comandos (ASSOC…WMIC) e "comando /?" mostra a ajuda de cada um, com pausa "Pressione qualquer tecla para continuar. . .". CD, CD .., DIR, TYPE, MD, DEL, COPY, MOVE, REN e TREE usam os arquivos do disco do PC. No Raiz OS e no Pomar OS: help, man comando (q sai), ls, cd, pwd, cat, mkdir, rm, cp, mv, touch e tree.' },
    { id: 'extensoes', t: 'Como gerar uma extensão (Znuny, GLPI, osTicket…)', onde: 'Mapa › Planta baixa › Ferramentas › Extensões',
      ex: ['como gerar extensao', 'extensao para o znuny', 'extensao glpi', 'sistema de chamados', 'pasta tecnica da extensao'],
      x: 'Ferramentas › Extensões abre o Construtor de extensões: escolha o sistema de chamados (Znuny/OTRS, GLPI, osTicket, CAU, iTop, Zammad…), o mapa e a qualidade; a pasta técnica gerada traz os arquivos e as instruções daquele sistema.' },
  ];

  /* ─────────────────────────── linguagem natural leve ─────────────────────────── */
  const VAZIAS = new Set(('a o as os um uma uns umas de do da dos das no na nos nas em ao aos e ou que se por para pra pro com meu minha meus minhas seu sua seus suas isso isto esse essa este esta estes estas eu voce voces me te lhe la lo ja ai aqui ali entao tipo favor poderia pode posso quero queria gostaria sobre qual quais como porque pq quando onde quem foi era ser sao estao estar ficar fica ficou ficaram ficam virar virou viraram vira viram aparece aparecem aparecendo aparecer esta tem ter ha muito muita muitos muitas tudo todo toda todos todas algum alguma mais menos so apenas sempre ainda bem the of to is in it nao sim faz fazer fazendo ele ela eles elas').split(' '));
  const GRUPOS = [
    ['caixa', 'caixas bloco blocos cubo cubos quadrado quadrados quadradinho paralelepipedo retangulo retangulos lowpoly simplificado simplificados simplificada simplificadas grosseiro'],
    ['objeto', 'objetos movel moveis coisa coisas item itens modelo modelos peca pecas'],
    ['detalhe', 'detalhes detalhado detalhados detalhamento lod definicao'],
    ['desempenho', 'lento lenta lentidao travando travado travada trava travamento travamentos engasgo engasgando pesado pesada lag fps performance rapido rapida devagar'],
    ['sumir', 'some somem sumindo sumiu desaparece desaparecem desaparecendo invisivel invisiveis'],
    ['configuracao', 'configuracoes config opcao opcoes ajuste ajustes preferencia preferencias'],
    ['3d', 'ver3d tridimensional'], ['2d', 'planta'],
    ['desligar', 'desativar tirar remover desabilitar'], ['ligar', 'ativar habilitar acionar'],
    ['computador', 'pc micro desktop notebook maquina gabinete'], ['internet', 'rede net wifi conexao'],
    ['resolucao', 'pixel pixels nitidez'], ['sombra', 'sombras'], ['textura', 'texturas'],
    ['extensao', 'extensoes plugin'], ['chamado', 'chamados ticket tickets helpdesk servicedesk'],
    ['terminal', 'prompt cmd console shell bash'], ['pasta', 'pastas diretorio diretorios'],
  ];
  const SIN = {}; GRUPOS.forEach(([c, l]) => { SIN[c] = c; l.split(' ').forEach((w) => { SIN[w] = c; }); });
  const SUF = ['amentos', 'imentos', 'amento', 'imento', 'idades', 'idade', 'mente', 'acoes', 'icoes', 'adora', 'adores', 'ador', 'acao', 'icao', 'ados', 'adas', 'idos', 'idas', 'ando', 'endo', 'indo', 'ado', 'ada', 'ido', 'ida', 'ais', 'eis', 'oes', 'ar', 'er', 'ir', 'as', 'es', 'os', 'a', 'e', 'o', 's'];
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function radical(w) { if (/^\d/.test(w) || w.length <= 4) return w; for (const s of SUF) if (w.length - s.length >= 4 && w.endsWith(s)) return w.slice(0, -s.length); return w; }
  /** termos(texto) → lista de radicais canônicos (sinônimos unificados, palavras vazias fora). */
  function termos(t) { const out = []; norm(t).split(' ').forEach((w) => { if (!w || w.length < 2 && !/\d/.test(w)) return; if (VAZIAS.has(w)) return; const c = SIN[w]; out.push(c || radical(w)); }); return out; }

  /* ─────────────────────────── índice ─────────────────────────── */
  const IX = { docs: [], df: new Map(), med: 1, pronto: false, comDados: false, vet: null, rede: null };
  const limpaHTML = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
  function addDoc(fonte, titulo, texto, extra) {
    texto = String(texto || '').trim(); if (texto.length < 12) return;
    const tt = termos(titulo), tx = termos(texto), tf = new Map();
    tx.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1)); tt.forEach((w) => tf.set(w, (tf.get(w) || 0) + 2));
    const d = Object.assign({ i: IX.docs.length, fonte, titulo: String(titulo || ''), texto, tf, n: tx.length + 2 * tt.length }, extra || {}); IX.docs.push(d);
    tf.forEach((_, w) => IX.df.set(w, (IX.df.get(w) || 0) + 1));
  }
  function fontesRuntime() {
    PERGUNTAS.forEach((p) => addDoc('faq', p.t, p.x + ' ' + p.ex.join('. '), { faq: p, onde: p.onde, peso: 1.5, resumo: p.x }));
    /* intenções-tutorial do buscador da 233ª (as regras do app) */
    try { (SEI().intencoes || []).filter((it) => it.tipo === 'tutorial').forEach((it) => { let r = ''; try { r = (it.resp() || {}).texto || ''; } catch (e) { /* ignora */ } addDoc('regra', it.sugestao || it.exemplos[0], r + ' ' + it.exemplos.join('. '), { resumo: r, peso: 1.2 }); }); } catch (e) { /* ignora */ }
    /* changelog: uma entrada por versão */
    try { const MC = window.ModalCards, f = MC && MC._cards && MC._cards.changelog; const h = f ? String(f()) : ''; const re = /<p><strong>([^<]{3,120})<\/strong>([\s\S]*?)<\/p>/g; let m; while ((m = re.exec(h))) addDoc('changelog', limpaHTML(m[1]), limpaHTML(m[2]).replace(/^—\s*/, ''), { peso: 0.8 }); } catch (e) { /* ignora */ }
    /* fichas dos objetos */
    try {
      const OD = window.ObjDocs, tipos = new Set(Object.keys((window.ObjDet && ObjDet.REG) || {}).concat(Object.keys(window.OBJECT3D_PROFILES || {})));
      if (OD && OD.textos) tipos.forEach((tp) => { let tx; try { tx = OD.textos(tp); } catch (e) { return; } if (!tx || tx.fonte === 'automatico') return; const nome = tx.nome || (window.ObjDet && ObjDet.REG[tp] && ObjDet.REG[tp].rotulo) || tp; const corpo = [tx.r, tx.u, tx.m, tx.faz, tx.pode, tx.teclas, tx.peca].map((v) => (Array.isArray(v) ? v.join('; ') : v || '')).filter(Boolean).join(' '); addDoc('objeto', nome, corpo, { onde: '📖 Documentação do objeto (' + tp + ')', peso: 0.9 }); });
    } catch (e) { /* ignora */ }
  }
  function fontesDados() {
    const D = window.BuscadorDocsDados363; if (!D || IX.comDados) return; IX.comDados = true;
    const ROT = { doc: 'Documentação', config: 'Configurações', dica: 'Dica de botão' };
    D.forEach((d) => addDoc(d.f, d.t || ROT[d.f], d.x, { arq: d.a, onde: d.f === 'config' ? 'Configurações (' + String(d.a || '').replace(/^js\//, '') + ')' : d.f === 'doc' ? d.a : '', peso: d.f === 'config' ? 1.1 : d.f === 'dica' ? 0.8 : 1 }));
    recalc();
  }
  function recalc() { IX.med = IX.docs.reduce((s, d) => s + d.n, 0) / Math.max(1, IX.docs.length); IX.vet = null; }
  let _carregando = null;
  function carregarDados() {
    if (window.BuscadorDocsDados363) { fontesDados(); return Promise.resolve(true); }
    if (_carregando) return _carregando;
    _carregando = new Promise((ok) => { try { const s = document.createElement('script'); s.src = 'js/core/buscador-docs-dados-363j.js'; s.onload = () => { fontesDados(); ok(true); }; s.onerror = () => ok(false); document.head.appendChild(s); } catch (e) { ok(false); } });
    return _carregando;
  }
  function garantir() { if (IX.pronto) return; IX.pronto = true; fontesRuntime(); fontesDados(); recalc(); if (!IX.comDados) carregarDados(); }

  /* ─────────────────────────── BM25 + cobertura ─────────────────────────── */
  const idf = (w) => { const n = IX.df.get(w) || 0; return Math.log(1 + (IX.docs.length - n + 0.5) / (n + 0.5)); };
  /** casa cada termo da pergunta com o vocabulário (exato ou, para ≥ 5 letras, parecido) → [{ w, alvos:[{t, s}] }] */
  function expandir(q) {
    const S = SEI(), vocab = IX._vocab && IX._vocabN === IX.df.size ? IX._vocab : (IX._vocab = [...IX.df.keys()], IX._vocabN = IX.df.size, IX._vocab);
    return q.map((w) => { const al = []; if (IX.df.has(w)) al.push({ t: w, s: 1 }); else if (w.length >= 5 && S && S.simPal) { for (const v of vocab) { if (Math.abs(v.length - w.length) > 2) continue; if (v[0] !== w[0]) continue; const s = S.simPal(w, v); if (s >= 0.82) al.push({ t: v, s }); } al.sort((a, b) => b.s - a.s); al.length = Math.min(al.length, 3); } return { w, alvos: al }; });
  }
  function bm25(qx, pesosQ) {
    const k1 = 1.2, b = 0.75, sc = new Float64Array(IX.docs.length), cob = new Float64Array(IX.docs.length); let pesoTot = 0;
    qx.forEach((q, qi) => {
      const wq = (pesosQ && pesosQ[qi]) || 1, idq = q.alvos.length ? Math.max(...q.alvos.map((a) => idf(a.t))) : 3; pesoTot += idq * wq;
      q.alvos.forEach((a) => { const id = idf(a.t); IX.docs.forEach((d, i) => { const f = d.tf.get(a.t); if (!f) return; sc[i] += wq * a.s * id * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.n / IX.med)); }); });
      /* cobertura: o termo conta uma vez (o melhor alvo) */
      IX.docs.forEach((d, i) => { let m = 0; q.alvos.forEach((a) => { if (d.tf.has(a.t) && a.s > m) m = a.s; }); if (m) cob[i] += wq * idq * m; });
    });
    return { sc, cob: Array.from(cob, (c) => (pesoTot ? c / pesoTot : 0)) };
  }

  /* ─────────────────────────── busca avançada: n-gramas, RRF, Rocchio, rede pequena ─────────────────────────── */
  const DIM = 2048;
  function hashS(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % DIM; }
  function vetor(texto) { const v = new Map(); norm(texto).split(' ').forEach((w) => { if (!w || VAZIAS.has(w)) return; const p = ' ' + (SIN[w] || w) + ' '; for (let i = 0; i + 3 <= p.length; i++) { const k = hashS(p.substr(i, 3)); v.set(k, (v.get(k) || 0) + 1); } }); let n = 0; v.forEach((x) => { n += x * x; }); n = Math.sqrt(n) || 1; v.forEach((x, k) => v.set(k, x / n)); return v; }
  function cosseno(a, b) { let s = 0; const [p, g] = a.size < b.size ? [a, b] : [b, a]; p.forEach((x, k) => { const y = g.get(k); if (y) s += x * y; }); return s; }
  function vetores() { if (IX.vet && IX.vet.length === IX.docs.length) return IX.vet; IX.vet = IX.docs.map((d) => vetor(d.titulo + ' ' + d.texto.slice(0, 600))); return IX.vet; }
  /* rede neural de 1 camada (regressão softmax) — entradas: radicais + 3-gramas com hashing; saídas: perguntas frequentes + intenções */
  function treinarRede() {
    if (IX.rede) return IX.rede; const t0 = performance.now(), classes = [], X = [], Y = [];
    PERGUNTAS.forEach((p) => { const c = classes.push({ id: 'faq:' + p.id, faq: p }) - 1; [p.t].concat(p.ex).forEach((f) => { X.push(feats(f)); Y.push(c); }); });
    try { (SEI().intencoes || []).forEach((it) => { const c = classes.push({ id: it.id, it }) - 1; it.exemplos.concat(it.sugestao ? [it.sugestao] : []).forEach((f) => { X.push(feats(f)); Y.push(c); }); }); } catch (e) { /* ignora */ }
    const K = classes.length, W = new Float32Array(K * DIM), B = new Float32Array(K), lr = 0.5;
    for (let ep = 0; ep < 40; ep++) for (let n = 0; n < X.length; n++) {
      const x = X[n], z = new Float32Array(K); for (let k = 0; k < K; k++) { let s = B[k]; x.forEach((v, j) => { s += W[k * DIM + j] * v; }); z[k] = s; }
      const mx = Math.max(...z); let se = 0; for (let k = 0; k < K; k++) { z[k] = Math.exp(z[k] - mx); se += z[k]; }
      for (let k = 0; k < K; k++) { const g = z[k] / se - (k === Y[n] ? 1 : 0); if (Math.abs(g) < 1e-4) continue; B[k] -= lr * g; x.forEach((v, j) => { W[k * DIM + j] -= lr * g * v; }); }
    }
    IX.rede = { classes, W, B, K, ms: +(performance.now() - t0).toFixed(1), exemplos: X.length }; return IX.rede;
  }
  function feats(f) { const v = vetor(f); termos(f).forEach((w) => { const k = hashS('#' + w); v.set(k, (v.get(k) || 0) + 0.7); }); return v; }
  function preverRede(q) { const R = treinarRede(), x = feats(q), z = new Float32Array(R.K); for (let k = 0; k < R.K; k++) { let s = R.B[k]; x.forEach((v, j) => { s += R.W[k * DIM + j] * v; }); z[k] = s; } const mx = Math.max(...z); let se = 0; for (let k = 0; k < R.K; k++) { z[k] = Math.exp(z[k] - mx); se += z[k]; } const out = []; for (let k = 0; k < R.K; k++) out.push({ c: R.classes[k], p: z[k] / se }); return out.sort((a, b) => b.p - a.p).slice(0, 3); }

  /* ─────────────────────────── frases de resposta ─────────────────────────── */
  function melhoresFrases(d, qset, n) {
    const fr = String(d.resumo || d.texto).split(/(?<=[.;!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9("“⚡📉🎯⛔↩])/).filter((s) => s.length > 15);
    if (fr.length <= n) return fr.join(' ');
    const sc = fr.map((f, i) => { const t = new Set(termos(f)); let s = 0; qset.forEach((w) => { if (t.has(w)) s += idf(w); }); return { f, i, s: s - i * 0.01 }; }).sort((a, b) => b.s - a.s).slice(0, n).sort((a, b) => a.i - b.i);
    return sc.map((x) => x.f).join(' ');
  }
  const corta = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);

  /** buscar(pergunta, { avancada, max }) → { resultados:[{ fonte, titulo, texto, onde, cobertura, escore, faq }], ms, avancada, rede } */
  function buscar(pergunta, opc) {
    opc = opc || {}; garantir(); const t0 = performance.now(), av = opc.avancada != null ? !!opc.avancada : avancada();
    let q = [...new Set(termos(pergunta))]; if (!q.length) return { resultados: [], ms: 0, avancada: av };
    let qx = expandir(q), { sc, cob } = bm25(qx), ordem = IX.docs.map((d, i) => i).filter((i) => sc[i] > 0);
    const final = new Map(); ordem.forEach((i) => final.set(i, sc[i] * (IX.docs[i].peso || 1) * (0.35 + cob[i])));
    let rede = null;
    if (av) {
      /* Rocchio: termos fortes dos 3 melhores entram com peso 0,3 */
      const top3 = [...final.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i]) => IX.docs[i]), extra = new Map();
      top3.forEach((d) => d.tf.forEach((f, w) => { if (!q.includes(w) && w.length > 3) extra.set(w, (extra.get(w) || 0) + f * idf(w)); }));
      const novos = [...extra.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w);
      if (novos.length) { const qx2 = qx.concat(novos.map((w) => ({ w, alvos: [{ t: w, s: 1 }] }))), r2 = bm25(qx2, qx.map(() => 1).concat(novos.map(() => 0.3))); r2.sc.forEach((v, i) => { if (v > 0 && !final.has(i)) final.set(i, 0); }); IX._r2 = r2; }
      /* n-gramas (cosseno) + fusão de rankings (RRF) */
      const vq = vetor(pergunta), V = vetores(), cos = V.map((v) => cosseno(vq, v)), kR = 60;
      const r1 = [...final.entries()].sort((a, b) => b[1] - a[1]).map(([i]) => i), rc = cos.map((c, i) => [i, c]).filter((x) => x[1] > 0.12).sort((a, b) => b[1] - a[1]).slice(0, 200).map(([i]) => i);
      const rrf = new Map(); r1.forEach((i, p) => rrf.set(i, (rrf.get(i) || 0) + 1 / (kR + p))); rc.forEach((i, p) => rrf.set(i, (rrf.get(i) || 0) + 1 / (kR + p)));
      final.clear(); rrf.forEach((v, i) => { const c2 = Math.max(cob[i], cos[i] * 0.9); cob[i] = c2; final.set(i, v * (IX.docs[i].peso || 1) * (0.35 + c2)); });
      /* rede pequena: vota numa pergunta frequente */
      rede = preverRede(pergunta);
      rede.forEach((r) => { if (r.c.faq && r.p > 0.35) { const d = IX.docs.find((x) => x.faq === r.c.faq); if (d) { final.set(d.i, (final.get(d.i) || 0) + r.p * 0.05); cob[d.i] = Math.max(cob[d.i], Math.min(0.95, r.p + 0.15)); } } });
    }
    const max = opc.max || 6, vistos = new Set();
    const res = [...final.entries()].sort((a, b) => b[1] - a[1]).map(([i, v]) => ({ d: IX.docs[i], v, c: cob[i] })).filter((x) => { const k = x.d.fonte + '|' + x.d.titulo + '|' + x.d.texto.slice(0, 40); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, max * 2);
    const qset = new Set(qx.flatMap((x) => x.alvos.map((a) => a.t)));
    const resultados = res.filter((x) => x.c >= 0.34).slice(0, max).map((x) => ({ i: x.d.i, fonte: x.d.fonte, titulo: x.d.titulo, texto: x.d.faq ? x.d.resumo : corta(melhoresFrases(x.d, qset, av ? 3 : 2), av ? 700 : 420), onde: x.d.onde || '', arq: x.d.arq || '', cobertura: Math.round(x.c * 100), escore: +x.v.toFixed(4), faq: x.d.faq ? x.d.faq.id : null }));
    return { resultados, ms: +(performance.now() - t0).toFixed(1), avancada: av, termos: q, rede: rede ? rede.map((r) => ({ id: r.c.id, p: Math.round(r.p * 100) })) : null, total: IX.docs.length, comDados: IX.comDados };
  }

  /* ─────────────────────────── integração com o SearchEngineInterpreter ─────────────────────────── */
  function avancada() { try { return localStorage.getItem(CHAVE_AV) === '1'; } catch (e) { return false; } }
  function definirAvancada(v) { try { localStorage.setItem(CHAVE_AV, v ? '1' : '0'); } catch (e) { /* ignora */ } }
  const NOME_FONTE = { faq: 'Pergunta frequente', regra: 'Regras do app', changelog: 'Novidades (changelog)', objeto: 'Ficha do objeto', config: 'Configurações', dica: 'Dica de botão', doc: 'Documentação' };
  /** complementar(pergunta, r) — chamado no fim do SearchEngineInterpreter.responder: decide entre a intenção e a documentação. */
  /* [364ª C] "o buscador web deve poder responder perguntas sobre o app. Por exemplo, 'Quantos objetos têm no app?' ou 'quantos tipos de
     objetos tem no app?'. Variações dessas perguntas devem ser compreendidas. Essa resposta está na janela 'Objetos e modelos' [...] Não sei se o
     valor é obtido na primeira abertura da janela ou se já está gravado" — não fica gravado: a janela 📊 Objetos e modelos conta na hora, a partir
     dos registros do app (ObjDet, tipos de Porta/Janela e o catálogo), e esta resposta usa a MESMA contagem (ListaObjetosModelos.contagem()), também
     feita na hora da pergunta — os dois números são sempre iguais. Pergunta com o nome de um objeto ("quantos tipos de animal") responde por ele. */
  function contagemObjetos(pergunta) {
    const q = norm(pergunta); if (!window.ListaObjetosModelos || !ListaObjetosModelos.contagem) return null;
    const pedeNum = /\b(quant[oa]s?|numero|total|contagem|qtd|qtde|quantidade|conta[rm]?)\b/.test(q), sobre = /\b(objetos?|tipos?|modelos?|itens|item|variac(ao|oes)|moveis|coisas)\b/.test(q);
    if (!pedeNum) return null;
    if (/\b(mapa|andar|andares|sala|salas|predio|cenario|aqui|nesta|neste|planta|ligad[oa]s?|conectad[oa]s?|online|rede)\b/.test(q) && !/\b(app|aplicativo|catalogo)\b/.test(q)) return null;   /* "quantos PCs tem no andar 2" é sobre o mapa, não sobre o catálogo */
    const C = ListaObjetosModelos.contagem(), pal = ' ' + q + ' ';
    const ignora = /^(objeto|tipo|modelo|item|porta|janela)$/;
    let alvo = null; C.lista.forEach((x) => { const n = norm(String(x.nome).split(/ \(| — | - /)[0]), c = norm(String(x.chave).replace(/\d+$/, '')); [n, c, n + 's', c + 's', n.replace(/ao$/, 'oes'), n.replace(/l$/, 'is')].forEach((w) => { if (w && w.length >= 3 && !ignora.test(w) && pal.indexOf(' ' + w + ' ') >= 0 && (!alvo || w.length > alvo.w.length)) alvo = { x, w }; }); });
    if (!alvo) { if (/\bporta(s)?\b/.test(q)) alvo = { x: C.lista.find((x) => x.chave === 'porta') }; else if (/\bjanela(s)?\b/.test(q) && !/janela objetos/.test(q)) alvo = { x: C.lista.find((x) => x.chave === 'janela') }; }
    if (!alvo && !sobre) return null;
    const quando = C.quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const fim = ' (Contado agora, às ' + quando + (C.versao ? ', na versão ' + C.versao : '') + ', a partir dos registros do próprio app — o mesmo número da janela 📊 Objetos e modelos, que também conta na hora em que abre; nada fica gravado, então objetos novos entram sozinhos.)';
    if (alvo && alvo.x) { const x = alvo.x; return { texto: 'O objeto ' + x.nome + ' tem ' + x.n + (x.n === 1 ? ' tipo/modelo' : ' tipos/modelos') + (x.modelos.length ? ': ' + x.modelos.join(', ') + '.' : '.') + fim, onde: 'Mapa › Planta baixa › Ferramentas › Objetos › Acessar modelos › 📊 Objetos e modelos (Tipo a tipo)' }; }
    const comVarios = C.lista.filter((x) => x.n >= 2).length;
    const quer = /\b(tipos?|modelos?|variac)/.test(q) && !/\btipos? de objetos?\b/.test(q) ? 'tipos' : /\btipos? de objetos?\b/.test(q) ? 'tipos-de-objetos' : 'objetos';
    const txt = quer === 'objetos' ? 'O app tem ' + C.objetos + ' objetos, que somam ' + C.tipos + ' tipos/modelos (' + comVarios + ' objetos têm 2 ou mais modelos).'
      : quer === 'tipos-de-objetos' ? 'O app tem ' + C.objetos + ' tipos de objetos (objetos diferentes no catálogo) e, contando cada modelo/variação deles, ' + C.tipos + ' tipos/modelos no total.'
      : 'Somando os modelos/variações de todos os objetos, o app tem ' + C.tipos + ' tipos/modelos, em ' + C.objetos + ' objetos.';
    return { texto: txt + fim, onde: 'Mapa › Planta baixa › Ferramentas › Objetos › Acessar modelos › 📊 Objetos e modelos' };
  }
  function complementar(pergunta, r, opc) {
    if (!r || !r.analise) return r;
    try { const c = contagemObjetos(pergunta); if (c) { r.analise = Object.assign({}, r.analise, { intencao: 'contagem-objetos', tipo: 'vivo', confianca: 95 }); r.texto = 'Entendimento: 95%. ' + c.texto + ' (Onde: ' + c.onde + '.)'; r.sugestoes = null; r.extra = ''; r.docs = []; r.docsInfo = { ms: 0, total: 0 }; r.principal = { fonte: 'faq', titulo: 'Objetos e tipos do app (contagem ao vivo)', texto: c.texto, onde: c.onde, cobertura: 95 }; return r; } } catch (e) { console.warn('[BuscadorDocs363] contagem', e); } let b; try { b = buscar(pergunta, { avancada: opc && opc.avancada }); } catch (e) { console.warn('[BuscadorDocs363]', e); return r; }
    const a = r.analise, L = b.resultados, top = L[0], seg = L[1], conf = a.confianca || 0;
    const tipoAcao = /^(comando|diagnostico|vivo)$/.test(a.tipo || '') && conf >= 70;   /* comandos/diagnósticos entendidos não são trocados */
    r.docs = L; r.docsInfo = { ms: b.ms, avancada: b.avancada, total: b.total, rede: b.rede, comDados: b.comDados };
    if (!top || tipoAcao) return r;
    const destaca = !seg || top.cobertura - seg.cobertura >= 12 || (top.faq && top.cobertura >= 60);
    const redeFaq = b.rede && b.rede[0] && /^faq:/.test(b.rede[0].id) && b.rede[0].p >= 50 ? b.rede[0].id.slice(4) : null;
    if (top.faq && (top.cobertura >= 60 || redeFaq === top.faq) && (top.cobertura >= conf || conf < 75)) {
      const c = Math.max(top.cobertura, redeFaq === top.faq ? b.rede[0].p : 0);
      r.analise = Object.assign({}, a, { intencao: 'faq:' + top.faq, tipo: 'documentação', confianca: c });
      r.texto = 'Entendimento: ' + c + '%. ' + top.texto + (top.onde ? ' (Onde: ' + top.onde + '.)' : ''); r.sugestoes = null; r.extra = '';
      r.docs = L.slice(1); r.principal = top; return r;
    }
    if (conf < (SEI().LIMIAR || 55)) {
      r.analise = Object.assign({}, a, { intencao: 'documentação', tipo: 'documentação', confianca: Math.max(conf, top.cobertura) });
      if (destaca && top.cobertura >= 70) { r.texto = 'Entendimento: ' + top.cobertura + '%. ' + top.texto + (top.onde ? ' (Onde: ' + top.onde + '.)' : ''); r.principal = top; r.docs = L.slice(1); }
      else r.texto = 'Entendimento: ' + Math.max(conf, top.cobertura) + '%. Não tenho uma única resposta certa — encontrei ' + L.length + ' resposta(s) possível(is) na documentação; veja abaixo qual corresponde à sua pergunta.';
      r.extra = r.extra || '';
    }
    return r;
  }
  function htmlDocs(r, esc) {
    const L = r.docs || [], I = r.docsInfo || {}; if (!L.length) return I.avancada != null ? '<div class="mut" style="margin-top:6px">Nada na documentação' + (I.comDados ? '' : ' (documentação ainda carregando — busque de novo em 1 s)') + '.</div>' : '';
    return '<div class="docs363"><div class="mut" style="margin:10px 0 4px"><b>' + (r.principal ? 'Veja também' : 'Respostas possíveis') + '</b> · ' + I.total + ' trechos da documentação · ' + I.ms + ' ms' + (I.avancada ? ' · busca avançada' + (I.rede ? ' (rede: ' + I.rede.slice(0, 2).map((x) => esc(x.id) + ' ' + x.p + '%').join(', ') + ')' : '') : '') + '</div>'
      + L.map((d) => '<div class="doc363"><div class="t363">' + esc(d.titulo || NOME_FONTE[d.fonte]) + ' <span class="f363">' + esc(NOME_FONTE[d.fonte] || d.fonte) + ' · ' + d.cobertura + '%</span></div><div>' + esc(d.texto) + '</div>' + (d.onde ? '<div class="mut">📍 ' + esc(d.onde) + '</div>' : '') + '</div>').join('') + '</div>';
  }
  const CSS = '.docs363 .doc363{border-left:3px solid #93c5fd;padding:4px 8px;margin:6px 0;background:#f8fafc;border-radius:0 6px 6px 0}.docs363 .t363{font-weight:600;color:#1d4ed8}.docs363 .f363{font-weight:400;font-size:11px;color:#64748b;margin-left:6px}.av363{display:inline-flex;gap:4px;align-items:center;font-size:12px;color:#475569;margin:4px 0 0;cursor:pointer}';

  /* pré-carrega os dados da documentação depois que o app abriu (não atrasa a abertura) */
  setTimeout(() => { try { (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => carregarDados()); } catch (e) { /* ignora */ } }, 8000);

  window.BuscadorDocs363 = { contagemObjetos, buscar, complementar, htmlDocs, CSS, termos, radical, PERGUNTAS, carregarDados, avancada, definirAvancada, treinarRede, preverRede, indice: () => IX, garantir, NOME_FONTE };
})();
