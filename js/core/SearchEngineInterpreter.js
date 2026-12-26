/* =====================================================================================================================
 * js/core/SearchEngineInterpreter.js — [233ª rodada, 12/10/2026] SITE DE BUSCA COM INTERPRETADOR SEMÂNTICO LOCAL (window.SearchEngineInterpreter).
 *
 * Pedido (prompt-IA "site de busca"): interpretador de linguagem natural 100 % no cliente, acessível pelo celular virtual e pelo navegador do PC,
 * que identifica padrões de fala, calcula e mostra a PORCENTAGEM DE ENTENDIMENTO, responde sobre as regras do próprio aplicativo, executa
 * comandos ("esconda as paredes"), diagnostica o cenário em tempo real ("por que o computador do andar 12 está sem internet?") e serve de
 * portal da cidade (notícias, clima, "status da guerra").
 *
 * COMO A CONFIANÇA É CALCULADA (analyzeQuery):
 *   1. normalização: minúsculas, sem acentos (NFD), sem pontuação; tokens; palavras vazias (de, o, a, que…) saem; plural simples → singular
 *      ("impressoras" → "impressora"), sinônimos ("pc"/"micro" → "computador", "luz" → "energia"…).
 *   2. similaridade entre palavras: sim(a, b) = 1 − Lev(a, b) / max(|a|, |b|) (Levenshtein = nº mínimo de inserções/remoções/trocas); prefixo
 *      comum ≥ 5 letras vale 0,9 (conjugações: "ligar"/"ligo"/"ligando"); abaixo de 0,72 conta 0 (ruído).
 *   3. para cada frase-exemplo E de cada intenção, com a frase Q do usuário:
 *        cobertura  C = Σ_e∈E  w(e)·max_q sim(e, q) / Σ w(e)      (quanto do exemplo o usuário disse; w = peso da palavra, palavras-chave 2×)
 *        precisão   Pr = Σ_q∈Q max_e sim(q, e) / |Q|              (quanto do que o usuário disse pertence ao exemplo)
 *        escore     S = (1 + β²)·C·Pr / (β²·Pr + C),  β = 1,3     (média harmônica ponderada — F-beta, favorece a cobertura)
 *      escore da intenção = máx sobre os exemplos (+ bônus de 0,08 se a intenção reconhece uma ENTIDADE da frase: tipo de objeto, andar, nº).
 *   4. ENTENDIMENTO = round(100·escore) (0–100 %). Abaixo de 55 %: "Entendimento: X%. Não compreendi totalmente. Você quis dizer '…' ou '…'?"
 *      (as 2 intenções seguintes mais próximas). O cálculo inteiro custa microssegundos (≈ 60 intenções × 3 exemplos × poucas palavras).
 * DIAGNÓSTICO: extrai ENTIDADE ("computador", "impressora", "telefone"…), LOCAL ("andar 12", nome do objeto) e SINTOMA ("sem internet", "sem
 *   energia", "mudo", "sem sinal") e percorre os grafos do mapa em memória: rede (NetworkManager: link/uplink/DHCP/gateway), energia do aparelho e
 *   do switch/rack (PCSim.fonteDeEnergia → tomada → disjuntor), rede elétrica da cidade (GlobalPowerGridEngine: apagão), telefonia (Telecom).
 * COMANDOS: viram ações no SDK da maquete (visibilidade de paredes/objetos no 2D e no 3D, hora do dia, clima, luzes).
 * HISTÓRICO: fila em memória gravada em lote (a cada 2 s) no IndexedDB 'buscador-historico'.
 * Interface: SearchEngineInterpreter.montar(elemento, { origem }) (celular — HTML nativo, inputs reais) e paginaHTML(q) (navegador do PC).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LIMIAR = 55;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;

  /* ─────────────────────────── normalização ─────────────────────────── */
  const VAZIAS = new Set('a o as os um uma uns umas de do da dos das no na nos nas em ao aos e ou que se por para pra pro com sem meu minha meus minhas seu sua isso isto esse essa este esta eu voce me te lhe la lo ja ai aqui ali entao tipo favor porfavor poderia pode quero queria gostaria sobre qual quais'.split(' '));
  const SINON = { pc: 'computador', micro: 'computador', computadores: 'computador', notebook: 'computador', desktop: 'computador', maquina: 'computador', luz: 'energia', eletricidade: 'energia', forca: 'energia', luzes: 'luz2', lampada: 'luz2', lampadas: 'luz2', net: 'internet', wifi: 'internet', web: 'internet', conexao: 'internet', conectar: 'ligar', liga: 'ligar', ligo: 'ligar', acender: 'acende', acenda: 'acende', apague: 'apaga', apagar: 'apaga', esconda: 'esconder', esconde: 'esconder', oculte: 'esconder', ocultar: 'esconder', sumir: 'esconder', suma: 'esconder', sumam: 'esconder', desapareca: 'esconder', mostre: 'mostrar', mostra: 'mostrar', exiba: 'mostrar', apareca: 'mostrar', reaparecer: 'mostrar', predios: 'predio', edificios: 'predio', edificio: 'predio', paredes: 'parede', muros: 'parede', celulares: 'celular', smartphone: 'celular', telefones: 'telefone', fone: 'telefone', tempo: 'clima', previsao: 'clima', meteorologia: 'clima', chovendo: 'chuva', chover: 'chuva', noticia: 'noticias', jornal: 'noticias', manchetes: 'noticias', guerra: 'guerra', missil: 'guerra', misseis: 'guerra', militar: 'guerra', impressoras: 'impressora', imprimir: 'impressora', funciona: 'funcionar', funcionando: 'funcionar', usinas: 'usina', trens: 'trem', metro: 'trem', elevadores: 'elevador', andares: 'andar', pavimento: 'andar', piso: 'andar', apagao: 'blackout', queda: 'blackout', blocos: 'caixa', bloco: 'caixa', cubo: 'caixa', cubos: 'caixa', caixas: 'caixa', moveis: 'objeto', objetos: 'objeto', itens: 'objeto' };
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function singular(w) { if (w.length > 4 && /oes$/.test(w)) return w.slice(0, -3) + 'ao'; if (w.length > 4 && /res$/.test(w)) return w.slice(0, -2); if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1); return w; }
  function tokens(t) { return norm(t).split(' ').filter(Boolean).map((w) => SINON[w] || w).filter((w) => !VAZIAS.has(w)).map((w) => SINON[w] || (/^\d+$/.test(w) ? w : SINON[singular(w)] || singular(w))); }
  /** Distância de Levenshtein (programação dinâmica em 2 linhas, O(|a|·|b|)). */
  function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = new Array(n + 1), c = new Array(n + 1); for (let j = 0; j <= n; j++) p[j] = j; for (let i = 1; i <= m; i++) { c[0] = i; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); const t = p; p = c; c = t; } return p[n]; }
  function simPal(a, b) { if (a === b) return 1; if (/^\d+$/.test(a) || /^\d+$/.test(b)) return 0; let pre = 0; while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++; if (pre >= 5) return 0.9; const s = 1 - lev(a, b) / Math.max(a.length, b.length); return s >= 0.72 ? s : 0; }

  /* ─────────────────────────── entidades ─────────────────────────── */
  const ENT = [
    ['computador', /computador|desktop|notebook|^pc/], ['impressora', /impressora/], ['telefone', /telefone|orelhao/], ['celular', /celular|smartphone/], ['switch', /switch|rack/],
    ['tv', /tv|televis/], ['radio', /radio/], ['piano', /piano/], ['usina', /usina/], ['predio', /predio|edificio|torre/], ['elevador', /elevador/], ['trem', /trem|metro|ferrovia/], ['camera', /camera|cftv/], ['quadro', /quadro|disjuntor/],
  ];
  function entidades(q) {
    const n = norm(q), out = {}; ENT.forEach(([k, re]) => { if (re.test(n) && !out.tipo) out.tipo = k; });
    let m = /andar\s*(\d+)/.exec(n) || /(\d+)\s*(?:o|º)?\s*andar/.exec(n); if (m) out.andar = +m[1];
    if (/sem internet|sem rede|nao conecta|offline|sem conexao|sem net/.test(n)) out.sintoma = 'internet';
    else if (/sem energia|sem luz|nao liga|desligad|apagad/.test(n)) out.sintoma = 'energia';
    else if (/mudo|sem linha|sem tom|nao chama|nao toca/.test(n)) out.sintoma = 'linha';
    else if (/sem sinal|sem cobertura|fora de area/.test(n)) out.sintoma = 'sinal';
    m = /"([^"]+)"/.exec(q) || /chamad[oa]\s+([\w\-\s]{2,30})/i.exec(q); if (m) out.nome = m[1].trim();
    return out;
  }

  /* ─────────────────────────── intenções ─────────────────────────── */
  const I = [];
  const intent = (id, tipo, exemplos, resp, extra) => I.push(Object.assign({ id, tipo, exemplos, resp, tk: exemplos.map(tokens) }, extra || {}));
  /* tutoriais (regras do aplicativo) */
  const T = (id, ex, txt, sug) => intent(id, 'tutorial', ex, () => ({ texto: txt }), { sugestao: sug || ex[0] });
  T('impressora', ['como ligar uma impressora', 'impressora nao imprime', 'como instalar impressora na rede'], 'Para a impressora funcionar ela precisa: (1) estar apoiada numa mesa ou fixada (não flutuando); (2) ter o cabo de força numa tomada com energia — o disjuntor do circuito ligado e sem desarme; (3) ter um cabo de rede (RJ45) até uma porta livre do switch (no rack ou na mesa) com link; (4) IP estático na faixa da rede ou DHCP respondendo; (5) estar instalada no computador (Painel de controle › Impressoras, ou fila do servidor de impressão). O painel da impressora mostra papel, toner e fila.', 'como ligar a impressora');
  T('rede', ['como conectar o computador na rede', 'como ligar a internet do computador', 'configurar rede ip'], 'Rede: ligue um cabo de rede da porta do computador até uma tomada de rede/patch panel e daí até um switch com energia; o switch precisa de uplink até o roteador/firewall. Com DHCP o IP vem sozinho; com IP fixo use a mesma faixa (ex.: 192.168.1.x / 255.255.255.0) e o gateway da rede. Cabos acima de 100 m perdem velocidade e acima de 110 m perdem o link. No 3D: tecla E na porta para conectar o cabo.');
  T('computador', ['como ligar o computador', 'computador nao liga', 'montar um pc'], 'Computador: precisa de fonte com a chave I/O ligada, cabo de força numa tomada energizada, cabos ATX 24 pinos e EPS 8 pinos na placa-mãe, CPU com cooler, memória e um disco com sistema. O botão liga no gabinete (ou E mirando o PC no 3D). Peças incompatíveis aparecem no painel do PC.');
  T('eletrica', ['como funciona a eletrica', 'disjuntor desarmou', 'como ligar a energia da sala'], 'Elétrica: cada quadro tem disjuntores; as tomadas e luminárias pertencem a circuitos. Sobrecarga (corrente maior que a do disjuntor) desarma o circuito — religue no painel do quadro (E no quadro, no 3D). Sem a rede da cidade (apagão) os quadros ficam sem energia.');
  T('elevador', ['como usar o elevador', 'chamar elevador'], 'Elevador: use a botoeira do andar (E) para chamar a cabine; dentro dela, clique no painel e escolha o andar. Na megatorre, entre na marcação do núcleo e escolha o andar no painel que aparece.');
  T('trem', ['como pegar o trem', 'subir no trem', 'andar de trem'], 'Trem: espere na plataforma; quando o trem para, entre — você é levado junto (carona). Para subir no teto use a escada da cabeceira: W sobe, S desce, Espaço solta.');
  T('usina', ['como funciona uma usina', 'como ligar a usina na rede', 'como gerar energia'], 'Usinas: coloque uma usina (categoria Energia), ajuste capacidade e quantidades no painel e use 🗼 Ligar à subestação para criar as torres. A subestação de distribuição alimenta os postes e os prédios no raio dela. Se a carga passar da geração, há apagão.');
  T('setores', ['como criar setores de renderizacao', 'otimizar mapa grande', 'setor volumetrico'], 'Setores: no mapa 2D use 🧊 Setores — desenhe caixas (ou detecção automática por cômodos, proximidade, grade ou andares). Objetos de um setor só entram na cena com a câmera dentro dele.');
  T('gancho', ['como usar o gancho', 'como me teletransportar', 'ir rapido para longe'], 'Gancho: no 3D, com o 🎯 Mirar ativo, segure Ctrl e dê dois cliques num ponto (chão, telhado) — o cabo puxa você até lá. No mapa 2D, Ctrl + dois cliques leva o personagem até o ponto.');
  T('celular', ['como usar o celular', 'instalar aplicativo no celular', 'celular sem sinal', 'como funciona o celular smartphone'], 'Celular: E mirando o celular (ou "Usar" no painel). Ícones arrastáveis; a Loja instala/desinstala apps; o Navegador abre este buscador; o Telefone liga para os aparelhos da maquete. Sem uma ERB (torre de celular) ligada cobrindo o lugar, fica sem sinal.');
  T('telefone', ['como ligar para alguem', 'telefone mudo', 'como ligar o telefone na central', 'como funciona o telefone fixo', 'telefone secretaria eletronica recado'], 'Telefone fixo: o aparelho precisa do fio até a tomada telefônica e daí até a central telefônica (botão 🔌 Ligar à central no painel). Se uma parede por onde o fio passa for apagada/destruída, a linha fica muda. Ocupado ou sem resposta → secretária eletrônica.');
  T('piano', ['como tocar piano', 'sentar no piano', 'como funciona o piano teclas'], 'Piano: E mirando o piano (ou o banco) para sentar; as teclas do computador tocam (linha A S D F G H J K = brancas, W E T Y U = pretas; Z/X mudam a oitava) e o mouse clica nas teclas 3D. Esc levanta.');
  T('teatro', ['quando tem espetaculo', 'horario do teatro', 'concerto da opera', 'como funciona o teatro opera'], 'Teatro e Ópera: a peça diária começa às 20h no teatro; o concerto da ópera é semanal (sábado, 20h). As luzes da plateia apagam e só o palco fica aceso; os cartazes mostram a atração.');
  T('escavar', ['como escavar o chao', 'construir embaixo da terra', 'fazer buraco'], 'Subsolo: no 3D, painel 🧱 Blocos › ⛏️ Escavar (tira a célula de terra mirada), 🟫 Aterrar devolve, 🛝 Rampa cria uma rampa de terra.');
  T('mapa', ['como ver o mapa', 'abrir o mapa 2d', 'voltar para a planta'], 'Mapa: aba 🗺️ Mapa no rodapé; "Ver em 3D" abre a visualização 3D. No 2D: roda do mouse = zoom, arrastar = mover.');
  /* comandos (SDK) */
  intent('cmd-esconder-paredes', 'comando', ['esconder as paredes', 'faca as paredes sumirem', 'tirar paredes'], () => comando('paredes', false), { sugestao: 'esconder as paredes' });
  intent('cmd-mostrar-paredes', 'comando', ['mostrar as paredes', 'paredes de volta'], () => comando('paredes', true), { sugestao: 'mostrar as paredes' });
  intent('cmd-esconder-predios', 'comando', ['esconder os predios', 'sumir com os predios'], () => comando('predios', false), { sugestao: 'esconder os prédios' });
  intent('cmd-mostrar-predios', 'comando', ['mostrar os predios', 'predios de volta'], () => comando('predios', true), { sugestao: 'mostrar os prédios' });
  intent('cmd-noite', 'comando', ['deixar de noite', 'mudar para noite', 'escurecer'], () => comando('hora', 21), { sugestao: 'deixar de noite' });
  intent('cmd-dia', 'comando', ['deixar de dia', 'mudar para dia', 'amanhecer'], () => comando('hora', 10), { sugestao: 'deixar de dia' });
  intent('cmd-chuva', 'comando', ['fazer chover', 'ligar chuva'], () => comando('clima', 'RAIN'), { sugestao: 'fazer chover' });
  intent('cmd-sol', 'comando', ['parar a chuva', 'tempo limpo', 'abrir o sol'], () => comando('clima', 'CLEAN'), { sugestao: 'parar a chuva' });
  intent('cmd-luzes-on', 'comando', ['acende as luz2', 'ligar as luz2'], () => comando('luzes', true), { sugestao: 'acender as luzes' });
  intent('cmd-luzes-off', 'comando', ['apaga as luz2', 'desligar as luz2'], () => comando('luzes', false), { sugestao: 'apagar as luzes' });
  /* diagnóstico */
  intent('diag-internet', 'diagnostico', ['por que o computador esta sem internet', 'computador do andar sem internet', 'impressora sem rede'], (q, e) => diagnostico(Object.assign({ sintoma: 'internet' }, e)), { sugestao: 'por que o computador está sem internet', entidade: true });
  intent('diag-energia', 'diagnostico', ['por que esta sem energia', 'computador nao liga sem energia', 'por que acabou a luz'], (q, e) => diagnostico(Object.assign({ sintoma: 'energia' }, e)), { sugestao: 'por que está sem energia', entidade: true });
  intent('diag-linha', 'diagnostico', ['por que o telefone esta mudo', 'telefone sem linha'], (q, e) => diagnostico(Object.assign({ sintoma: 'linha', tipo: 'telefone' }, e)), { sugestao: 'por que o telefone está mudo', entidade: true });
  intent('diag-sinal', 'diagnostico', ['por que o celular esta sem sinal', 'celular sem cobertura'], (q, e) => diagnostico(Object.assign({ sintoma: 'sinal', tipo: 'celular' }, e)), { sugestao: 'por que o celular está sem sinal', entidade: true });
  intent('diag-blackout', 'diagnostico', ['tem blackout na cidade', 'status da rede eletrica', 'quanto de energia a cidade consome'], () => statusRede(), { sugestao: 'status da rede elétrica' });
  /* sistemas vivos */
  intent('vivo-noticias', 'vivo', ['noticias de hoje', 'ultimas noticias', 'o que aconteceu na cidade'], () => noticias(), { sugestao: 'notícias de hoje' });
  intent('vivo-clima', 'vivo', ['previsao do clima', 'como esta o clima', 'vai chover hoje'], () => clima(), { sugestao: 'previsão do tempo' });
  intent('vivo-guerra', 'vivo', ['status da guerra', 'tem guerra', 'bases de missil'], () => guerra(), { sugestao: 'status da guerra' });
  intent('vivo-hora', 'vivo', ['que hora', 'qual a hora agora', 'que dia e hoje'], () => { const TM = window.TimeManager, h = TM && TM.hora ? TM.hora() : 12; return { texto: 'Agora são ' + String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0') + (TM && TM.diaDoAno ? ' do dia ' + TM.diaDoAno() + ' do ano' : '') + ' (relógio da maquete).' }; }, { sugestao: 'que horas são' });
  intent('vivo-usinas', 'vivo', ['quanto as usinas estao gerando', 'geracao das usinas'], () => usinas(), { sugestao: 'geração das usinas' });
  intent('busca-objeto', 'busca', ['onde fica', 'procurar objeto', 'encontrar no mapa'], (q) => buscarObjetos(q), { sugestao: 'onde fica a impressora' });

  /* ─────────────────────────── motor de probabilidade ─────────────────────────── */
  const PESO_CHAVE = new Set(['impressora', 'internet', 'energia', 'computador', 'telefone', 'celular', 'parede', 'predio', 'clima', 'noticias', 'guerra', 'blackout', 'esconder', 'mostrar', 'chuva', 'noite', 'dia', 'piano', 'trem', 'elevador', 'usina', 'gancho', 'setor', 'luz2', 'mudo', 'sinal', 'escavar', 'teatro', 'hora']);
  function escoreExemplo(et, qt) {
    if (!et.length || !qt.length) return 0; let num = 0, den = 0;
    et.forEach((e) => { const w = PESO_CHAVE.has(e) ? 2 : 1; let b = 0; qt.forEach((q) => { const s = simPal(e, q); if (s > b) b = s; }); num += w * b; den += w; });
    const C = num / den; let p = 0; qt.forEach((q) => { let b = 0; et.forEach((e) => { const s = simPal(q, e); if (s > b) b = s; }); p += b; }); const Pr = p / qt.length;
    if (!C || !Pr) return 0; const b2 = 1.69; return (1 + b2) * C * Pr / (b2 * Pr + C);
  }
  /** analyzeQuery(texto) → { intencao, confianca (0–100), entidades, ranking: [{ id, escore }] } */
  function analyzeQuery(userText) {
    const t0 = performance.now(), qt = tokens(userText), ents = entidades(userText);
    const rank = I.map((it) => { let s = 0; it.tk.forEach((et) => { const v = escoreExemplo(et, qt); if (v > s) s = v; }); if (it.entidade && (ents.tipo || ents.andar != null || ents.sintoma)) s = Math.min(1, s + 0.08); return { it, s }; }).sort((a, b) => b.s - a.s);
    const best = rank[0];
    return { texto: userText, tokens: qt, intencao: best && best.s > 0 ? best.it.id : null, tipo: best ? best.it.tipo : null, confianca: Math.round((best ? best.s : 0) * 100), entidades: ents, ranking: rank.slice(0, 5).map((r) => ({ id: r.it.id, escore: Math.round(r.s * 100), sugestao: r.it.sugestao || r.it.exemplos[0] })), ms: +(performance.now() - t0).toFixed(2), _rank: rank };
  }
  /* ─────────────────────────── [234ª] busca no ACERVO da biblioteca (resposta só com o que está nos livros) ─────────────────────────── */
  const META_AC = new Set('livro livros acervo biblioteca fala falam falar trata tratam tratar explique explica explicar explicame acordo segundo diz dizem conte mostre existe existem algum alguma alguns algumas tem ha porque como onde quando o oque quem quanto quantos quanta quantas funciona funcionam funcionar serve servem servir significa significam quer dizer foi era foram ser sera feita feito feitas feitos usa usam usada usado usadas usados usar utiliza utilizada utilizado faz fazem fazer pode podem dentro'.split(' '));
  const _idxAc = new WeakMap();
  function indiceAcervo(livros) {
    let I = _idxAc.get(livros); if (I) return I; const fr = [], df = new Map();
    livros.forEach((l) => l.capitulos.forEach((c, ci) => String(c.texto).split(/(?<=[.;!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])/).forEach((f, fi) => { const tk = tokens(f), set = new Set(tk); fr.push({ l, ci, fi, f, tk: set, n: tk.length || 1 }); set.forEach((t) => df.set(t, (df.get(t) || 0) + 1)); })));
    const med = fr.reduce((s, x) => s + x.n, 0) / Math.max(1, fr.length), tit = new Map(livros.map((l) => [l.id, new Set(tokens(l.titulo))])); I = { fr, df, med, tit, N: fr.length }; _idxAc.set(livros, I); return I;
  }
  /** buscarAcervo(pergunta, livros?) → { resposta, trechos:[{ livro, titulo, capitulo, texto, escore }], livros:[ids], confianca } */
  function buscarAcervo(pergunta, livros) {
    livros = livros || (window.LibraryCatalog ? window.LibraryCatalog.LIVROS : []); if (!livros.length) return { resposta: 'O acervo está vazio.', trechos: [], livros: [], confianca: 0 };
    const AUT = /^(invent|patent|crio|criou|criad|constru|descob|desenvolv|projet|fabric)/, nq = norm(pergunta), q = [...new Set(tokens(pergunta).filter((t) => !META_AC.has(t)).map((t) => (AUT.test(t) ? '§autoria' : t)))];   /* [234ª] inventou/criou/patenteou… = mesma ideia (autoria) */ if (!q.length) return { resposta: 'Diga o assunto que você procura no acervo.', trechos: [], livros: [], confianca: 0 };
    const I = indiceAcervo(livros), idf = (t) => (t === '§autoria' ? 1.6 : Math.log(1 + I.N / (I.df.get(t) || 0.5)));
    const casa = (t, set) => { if (t === '§autoria') { for (const w of set) if (AUT.test(w)) return 1; return 0; } if (set.has(t)) return 1; if (/^\d+$/.test(t)) return 0; let b = 0; set.forEach((w) => { const v = simPal(t, w); if (v > b) b = v; }); return b >= 0.84 ? b : 0; };
    const peso = q.reduce((t, w) => t + idf(w), 0) || 1, def = /\b(o que e|o que sao|defin|explique|explica|significa)\b/.test(nq), quant = /\b(quant[oa]s?|qual o valor|qual a)\b/.test(nq);
    const capCob = new Map(); I.fr.forEach((x) => { const k = x.l.id + ':' + x.ci; let m = capCob.get(k); if (!m) capCob.set(k, m = new Map()); q.forEach((t) => { const v = Math.max(casa(t, x.tk), 0.6 * casa(t, I.tit.get(x.l.id))); if (v > (m.get(t) || 0)) m.set(t, v); }); });
    const covCap = (x) => { const m = capCob.get(x.l.id + ':' + x.ci); let s2 = 0; q.forEach((t) => { if (m.get(t)) s2 += idf(t); }); return s2 / peso; };
    const res = I.fr.map((x) => { let sc = 0, cob = 0; q.forEach((t) => { const m = casa(t, x.tk); if (m) { sc += idf(t) * m; cob += idf(t); } }); if (!sc) return { x, sc: 0 }; const cc = covCap(x), norma = 0.6 + 0.4 * x.n / I.med, nf = norm(x.f); let bonus = 1; if (def && q.some((t) => new RegExp('^(o |a |um |uma )?' + t + '\\w* (e|sao) ').test(nf))) bonus *= 2; if (quant && /\d/.test(x.f)) bonus *= q.some((t) => new RegExp('\\d[\\d.,]*\\s+' + t.slice(0, 5)).test(nf)) ? 2.2 : 1.3; if (/\bquem\b/.test(nq) && /[A-ZÁÉÍÓÚ][a-zà-ú]+ (?:[A-Z][a-zà-ú]+ )?[A-Z][a-zà-ú]+/.test(x.f)) bonus *= 1.5; if (/\bquando\b/.test(nq) && /\b1[5-9]\d\d\b|\b20\d\d\b/.test(x.f)) bonus *= 1.5; const tt = I.tit.get(x.l.id); let tc = 0; q.forEach((t) => { if (casa(t, tt)) tc += idf(t); }); bonus *= 1 + 0.8 * tc / peso; return { x, sc: sc / norma * (0.3 + cob / peso) * (0.4 + cc) * bonus, cob: cc }; }).filter((r) => r.sc > 0).sort((a, b) => b.sc - a.sc);
    const vocab = [...I.df.keys()], desconhecidos = q.filter((t) => t !== '§autoria' && t.length >= 4 && !/^\d+$/.test(t) && !I.df.has(t) && !vocab.some((w) => simPal(t, w) >= 0.84)), lim = desconhecidos.length ? 0.75 : 0.38;   /* termo que não existe no acervo (ex.: "ponte") exige cobertura alta */
    if (!res.length || res[0].cob < lim) return { resposta: 'Não encontrei nada sobre "' + q.filter((t) => t !== '§autoria').join(' ') + '" no acervo desta biblioteca. Posso procurar outro assunto.', trechos: [], livros: [], confianca: res.length ? Math.round(res[0].cob * 50) : 0 };
    const top = res.slice(0, 8), trechos = top.map((r) => ({ livro: r.x.l.id, titulo: r.x.l.titulo, capitulo: r.x.l.capitulos[r.x.ci].titulo, texto: r.x.f, escore: +r.sc.toFixed(2) }));
    const porLivro = new Map(); res.slice(0, 30).forEach((r) => { if (r.cob < 0.38) return; const k = r.x.l.id; const v = porLivro.get(k) || { l: r.x.l, sc: 0, caps: new Set() }; v.sc += r.sc; v.caps.add(r.x.l.capitulos[r.x.ci].titulo); porLivro.set(k, v); });
    const lv = [...porLivro.values()].sort((a, b) => b.sc - a.sc), conf = Math.min(100, Math.round(res[0].cob * 100));
    if (/\b(quais|que|qual|lista|listar|algum|alguns|existe|existem|tem)\b.*\blivros?\b|\blivros?\b.*\b(falam|fala|tratam|trata|sobre)\b/.test(nq)) {
      return { resposta: 'No acervo, ' + (lv.length === 1 ? 'o livro que trata disso é ' : 'os livros que tratam disso são: ') + lv.slice(0, 4).map((v) => '«' + v.l.titulo + '» (' + [...v.caps].slice(0, 2).join('; ') + ', CDD ' + v.l.cdd + ')').join(', ') + '.', trechos, livros: lv.map((v) => v.l.id), confianca: conf, modo: 'lista' };
    }
    const b = top[0].x, cap = b.l.capitulos[b.ci], viz = top.filter((r) => r.x.l === b.l && r.x.ci === b.ci && r.x !== b && Math.abs(r.x.fi - b.fi) <= 3).sort((a, c) => a.x.fi - c.x.fi).slice(0, 1).map((r) => r.x.f);
    const corpo = [b.f].concat(viz).join(' '), outros = lv.filter((v) => v.l !== b.l).slice(0, 2).map((v) => '«' + v.l.titulo + '»');
    return { resposta: 'Segundo o livro «' + b.l.titulo + '», ' + cap.titulo.replace(/^\d+\.\s*/, 'capítulo "') + '": ' + corpo + (outros.length ? ' Veja também ' + outros.join(' e ') + '.' : ''), trechos, livros: lv.map((v) => v.l.id), confianca: conf, modo: 'explica', livro: b.l.id, capitulo: b.ci };
  }
  /** Responde (executa a intenção) → { analise, texto, html, acao } */
  function responder(userText, opc) {
    if (/\b(livros?|acervo|biblioteca)\b/.test(norm(userText)) && window.LibraryCatalog) { const t0 = performance.now(), r = buscarAcervo(userText); const a = { intencao: 'acervo', tipo: 'biblioteca', confianca: r.confianca, ms: +(performance.now() - t0).toFixed(1), entidades: {}, ranking: [] }; historico(userText, a, opc); return { analise: a, texto: 'Entendimento: ' + a.confianca + '%. ' + r.resposta, acervo: r }; }   /* [234ª] */
    const a = analyzeQuery(userText); historico(userText, a, opc);
    /* [363ª, lote J] a documentação inteira entra na resposta (js/core/buscador-363j.js): perguntas frequentes, changelog, fichas, configurações */
    const doc = (r) => (window.BuscadorDocs363 ? BuscadorDocs363.complementar(userText, r, opc) : r);
    if (!a.intencao || a.confianca < LIMIAR) {
      const alt = a.ranking.slice(0, 2).map((r) => "'" + r.sugestao + "'"); const objs = buscarObjetos(userText, true);
      return doc({ analise: a, texto: 'Entendimento: ' + a.confianca + '%. Não compreendi totalmente. Você quis dizer ' + alt.join(' ou ') + '?', sugestoes: a.ranking.slice(0, 2).map((r) => r.sugestao), extra: objs.lista && objs.lista.length ? objs.texto : '' });
    }
    const it = a._rank[0].it; let r; try { r = it.resp(userText, a.entidades) || {}; } catch (e) { r = { texto: 'Erro ao responder: ' + e.message }; }
    return doc(Object.assign({ analise: a, texto: 'Entendimento: ' + a.confianca + '%. ' + (r.texto || '') }, r, { texto: 'Entendimento: ' + a.confianca + '%. ' + (r.texto || '') }));
  }

  /* ─────────────────────────── respostas: comandos ─────────────────────────── */
  const TIPOS_PREDIO = /^(predio-|edificio-modular|megatorre|hospital|quartel|delegacia|galpao|ete|estacao-|teatro-|opera-)/;
  function comando(qual, val) {
    const mapas = [window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData, window.MapView && MapView._map].filter((m, i, a) => m && a.indexOf(m) === i);
    let n = 0;
    if (qual === 'paredes') mapas.forEach((m) => (m.walls || []).forEach((w) => { if (val) delete w.visibility; else w.visibility = false; n++; }));
    else if (qual === 'predios') mapas.forEach((m) => (m.objects || []).forEach((o) => { if (TIPOS_PREDIO.test(o.tipo || '') || o.edificioId) { if (val) delete o.visibility; else o.visibility = false; n++; } }));
    else if (qual === 'hora') { if (window.TimeManager && TimeManager.setHora) TimeManager.setHora(val); return { texto: val >= 18 ? 'Pronto: agora é noite (21h) — as luzes da cidade acendem.' : 'Pronto: agora é dia (10h).', acao: 'hora' }; }
    else if (qual === 'clima') { const W = window.WeatherEnvironmentSystem; if (W && W.setEstado) W.setEstado(val); return { texto: val === 'RAIN' ? 'Pronto: começou a chover.' : 'Pronto: o tempo abriu.', acao: 'clima' }; }
    else if (qual === 'luzes') { const m = mapa(), E = window.Eletrica, d = E && E.dados ? E.dados(m) : null; if (!d) return { texto: 'Não há sistema elétrico neste mapa.' }; (d.circuitos || []).filter((c) => c.tipo === 'iluminacao').forEach((c) => { try { E.alternarCircuito(c.id, val); n++; } catch (e) { /* ignora */ } }); return { texto: n ? (val ? 'Acendi ' : 'Apaguei ') + n + ' circuito(s) de iluminação.' : 'Nenhum circuito de iluminação encontrado.', acao: 'luzes' }; }
    const m = mapa(); try { if (window.DB && m) DB.saveMap(m); } catch (e) { /* ignora */ }
    try { if (window.View3D && View3D._engine && View3D._rebuildScene) View3D._rebuildScene(); } catch (e) { /* ignora */ }
    if (window.MapView) MapView._redrawDirty = true;
    return { texto: n ? (val ? 'Pronto: ' + n + ' ' + qual + ' voltaram a aparecer no 2D e no 3D.' : 'Pronto: ' + n + ' ' + qual + ' ocultos no 2D e no 3D (diga "mostrar as ' + qual + '" para voltar).') : 'Não há ' + qual + ' neste mapa.', acao: qual };
  }

  /* ─────────────────────────── respostas: diagnóstico ─────────────────────────── */
  const NOMES = { computador: 'computador', impressora: 'impressora', telefone: 'telefone', celular: 'celular', switch: 'switch', tv: 'TV', radio: 'rádio' };
  function candidatos(m, e) {
    const S = window.PCSim, cl = (o) => (S && S.classeDe ? S.classeDe(o.tipo) : '');
    let l = (m.objects || []).filter((o) => {
      if (e.tipo === 'computador') return cl(o) === 'desktop' || cl(o) === 'notebook';
      if (e.tipo === 'impressora') return cl(o) === 'impressora';
      if (e.tipo === 'switch') return cl(o) === 'infra';
      if (e.tipo === 'telefone') return /^(telefone|secretaria-eletronica|robo-secretaria)/.test(o.tipo);
      if (e.tipo === 'celular') return /^(smartphone|celular-)/.test(o.tipo);
      return cl(o) === 'desktop' || cl(o) === 'notebook';
    });
    if (e.andar != null) { const A = window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo : (o) => o.piso || 0; l = l.filter((o) => A(o) === e.andar); }
    if (e.nome) { const nn = norm(e.nome); l = l.filter((o) => norm(o.nome).includes(nn)); }
    return l;
  }
  function diagnostico(e) {
    const m = mapa(); if (!m) return { texto: 'Nenhum mapa aberto.' };
    if (e.sintoma === 'sinal') { const TM = window.GlobalTelecomAndRFGridEngine; const l = candidatos(m, Object.assign({}, e, { tipo: 'celular' })); if (!TM) return { texto: 'Telecomunicações indisponíveis.' }; if (!l.length) return { texto: 'Não há celular no mapa para diagnosticar.' }; return { texto: l.map((o) => { const s = TM.sinal(m, o.x, o.y); return (o.nome || 'Celular') + ': ' + (s.barras ? s.barras + ' barra(s) de sinal da ' + s.nome + ' (' + s.tec + ', ' + Math.round(s.dist) + ' m da torre).' : 'sem sinal — ' + s.motivo); }).join(' ') }; }
    if (e.sintoma === 'linha') { const TM = window.GlobalTelecomAndRFGridEngine; const l = candidatos(m, Object.assign({}, e, { tipo: 'telefone' })); if (!TM) return { texto: 'Telefonia indisponível.' }; if (!l.length) return { texto: 'Não há telefone fixo no mapa.' }; return { texto: l.slice(0, 4).map((o) => { const r = TM.linhaOk(m, o.id); return (o.nome || 'Telefone') + ': ' + (r.ok ? 'linha OK (nº ' + TM.numeroDe(m, o.id) + ', central ' + r.central + ').' : 'MUDO — ' + r.motivo); }).join(' ') }; }
    const tipoQ = e.tipo && NOMES[e.tipo] ? e.tipo : 'computador', l = candidatos(m, Object.assign({}, e, { tipo: tipoQ }));
    if (!l.length) return { texto: 'Não encontrei ' + (NOMES[tipoQ] || 'aparelho') + (e.andar != null ? ' no andar ' + e.andar : '') + (e.nome ? ' chamado "' + e.nome + '"' : '') + ' neste mapa.' };
    const S = window.PCSim, NM = window.NetworkManager, GPE = window.GlobalPowerGridEngine, IR = window.InfraRede;
    const linhas = l.slice(0, 3).map((o) => {
      const nome = (o.nome || NOMES[tipoQ]) + (e.andar != null ? ' do andar ' + e.andar : '');
      if (GPE && GPE.semEnergia && GPE.semEnergia(o)) return nome + ' está sem energia porque a cidade está em APAGÃO: a carga passou da geração das usinas (veja ⚡ Rede elétrica).';
      const f = S && S.fonteDeEnergia ? S.fonteDeEnergia(m, o) : { ok: true };
      if (!f.ok) { const circ = ((m.eletrica && m.eletrica.circuitos) || []).filter((c) => c.desarmado || c.ligado === false); return nome + ' está sem energia: ' + f.motivo + (circ.length ? ' Circuito(s) desligado(s)/desarmado(s): ' + circ.slice(0, 3).map((c) => c.nome + (c.desarmado ? ' (desarmado por sobrecarga)' : ' (desligado)')).join(', ') + '.' : ''); }
      if (e.sintoma === 'energia') return nome + ' tem energia: cabo de força na tomada e o circuito ligado.';
      if (!NM) return nome + ': diagnóstico de rede indisponível.';
      const st = NM.estado(m, o);
      if (!st.link) return nome + ' está sem internet porque não há link de rede: o cabo RJ45 não chega a um switch ligado (confira o cabo até a tomada de rede/patch panel e o patch cord até o switch).';
      const via = (m.objects || []).find((x) => x.nome === st.via || x.tipo === st.via);
      if (via && IR && IR.ativo && !IR.ativo(m, via)) { const fv = S.fonteDeEnergia(m, via); return nome + ' está sem internet porque o cabo de rede chega ao ' + (via.nome || 'switch') + ', mas ele está sem energia' + (fv && !fv.ok ? ': ' + fv.motivo : '.') ; }
      if (!st.uplink) return nome + ' tem link com o ' + (st.via || 'switch') + ', mas o switch não tem uplink até o roteador/firewall (sem saída para a internet).';
      if (!st.ip || /^169\.254/.test(st.ip)) return nome + ' está sem internet porque não recebeu IP: o servidor DHCP não respondeu (IP automático ' + (st.ip || '—') + ').';
      if (!st.gateway) return nome + ' tem IP ' + st.ip + ' mas nenhum gateway configurado.';
      const pg = NM.ping ? NM.ping(m, o, st.gateway) : { ok: true }; if (!pg.ok) return nome + ' tem IP ' + st.ip + ', mas não alcança o gateway ' + st.gateway + ': ' + (pg.motivo || 'sem rota') + '.';
      return nome + ' está com a rede OK: IP ' + st.ip + ', gateway ' + st.gateway + ', ' + (st.mbps || 0) + ' Mb/s via ' + (st.via || 'switch') + '.';
    });
    return { texto: linhas.join(' ') + (l.length > 3 ? ' (+' + (l.length - 3) + ' outro(s)).' : '') };
  }
  function statusRede() { const GPE = window.GlobalPowerGridEngine, m = mapa(); if (!GPE || !m || !GPE.calculateGlobalGridLoad) return { texto: 'Sem rede elétrica municipal neste mapa.' }; const b = GPE.calculateGlobalGridLoad(m) || GPE.balanco || {}; return { texto: 'Rede elétrica: ' + (b.geracao || 0).toFixed(0) + ' MW de geração para ' + (b.consumo || 0).toFixed(0) + ' MW de carga' + (GPE.apagoes && GPE.apagoes.size ? ' — APAGÃO em andamento.' : ' — operação normal.') }; }
  function usinas() { const U = window.Usinas, m = mapa(); if (!U || !m) return { texto: 'Sem usinas.' }; const l = (m.objects || []).filter(U.ehUsina); if (!l.length) return { texto: 'Não há usinas neste mapa.' }; let t = 0; const it = l.map((o) => { const mw = U.potenciaMW(o); t += mw; return (o.nome || U.DEF[o.tipo].rotulo.split('(')[0].trim()) + ' ' + mw.toFixed(0) + ' MW'; }); return { texto: 'Usinas gerando ' + t.toFixed(0) + ' MW agora: ' + it.join('; ') + '.' }; }
  function clima() { const W = window.WeatherEnvironmentSystem, TM = window.TimeManager; if (!W) return { texto: 'Sem sistema de clima.' }; const P = W.PARAMS[W.estado] || {}, a = W.atual || {}; const temp = Math.round(24 + (a.temp || 0) + (TM && TM.hora ? Math.sin(((TM.hora() - 9) / 24) * Math.PI * 2) * 4 : 0)); return { texto: (P.icone || '') + ' ' + (P.rotulo || W.estado) + ', ' + temp + ' °C, vento ' + (2 + (a.vento || 0) * 6).toFixed(1) + ' m/s' + (a.chuva > 0.05 ? ', chuva ' + Math.round(W.densidadeChuva() * 100) + ' %' : '') + (W.automatico ? '. O clima muda sozinho a cada 2–6 h.' : '.') }; }
  function noticias() { const BM = window.BroadcastManager; if (BM && BM.manchetes) { const l = BM.manchetes(5); return { texto: 'Manchetes da cidade: ' + l.map((x) => x.titulo).join(' • '), lista: l }; } return { texto: 'Sem emissoras de TV/rádio na cidade — coloque uma emissora para ter o noticiário.' }; }
  function guerra() { const m = mapa(), l = ((m && m.objects) || []).filter((o) => /militar|missil|bunker|base-aerea|quartel-exercito|bateria-antiaerea/.test(o.tipo || '')); return { texto: l.length ? l.length + ' instalação(ões) militar(es) no mapa: ' + l.slice(0, 5).map((o) => o.nome || o.tipo).join(', ') + '. Nenhum ataque registrado no momento.' : 'Nenhum conflito: não há bases militares nem mísseis neste mapa. Situação de paz.' }; }
  function buscarObjetos(q, silencioso) {
    const m = mapa(); if (!m) return { texto: '', lista: [] }; const qt = tokens(q).filter((t) => !['onde', 'fica', 'procurar', 'encontrar', 'mapa', 'esta'].includes(t)); if (!qt.length) return { texto: silencioso ? '' : 'Diga o nome do objeto.', lista: [] };
    const l = (m.objects || []).map((o) => { const nt = tokens((o.nome || '') + ' ' + (o.tipo || '').replace(/[-_]/g, ' ')); let s = 0; qt.forEach((t) => { let b = 0; nt.forEach((n) => { const v = simPal(t, n); if (v > b) b = v; }); s += b; }); return { o, s: s / qt.length }; }).filter((x) => x.s >= 0.75).sort((a, b) => b.s - a.s).slice(0, 6);
    return { texto: l.length ? 'Encontrei: ' + l.map((x) => (x.o.nome || x.o.tipo) + ' (x ' + (+x.o.x).toFixed(1) + ', y ' + (+x.o.y).toFixed(1) + (x.o.piso ? ', andar ' + x.o.piso : '') + ')').join('; ') + '.' : (silencioso ? '' : 'Nenhum objeto com esse nome no mapa.'), lista: l.map((x) => x.o) };
  }

  /* ─────────────────────────── histórico (IndexedDB, gravação em lote) ─────────────────────────── */
  const H = { fila: [], t: null, db: null, mem: [] };
  function abrirDB() { if (H.db) return H.db; H.db = new Promise((ok) => { try { if (!window.indexedDB) return ok(null); const r = indexedDB.open('buscador-historico', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('buscas', { keyPath: 'id', autoIncrement: true }); } catch (e) { /* ignora */ } }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }); return H.db; }
  function historico(q, a, opc) {
    const it = { q, intencao: a.intencao, confianca: a.confianca, origem: (opc && opc.origem) || 'site', em: Date.now() }; H.mem.unshift(it); if (H.mem.length > 50) H.mem.length = 50; H.fila.push(it);
    if (H.t) return; H.t = setTimeout(() => { H.t = null; const lote = H.fila.splice(0); abrirDB().then((db) => { if (!db || !lote.length) return; try { const tx = db.transaction('buscas', 'readwrite'), st = tx.objectStore('buscas'); lote.forEach((x) => st.add(x)); } catch (e) { /* ignora */ } }); }, 2000);
  }
  function lerHistorico(n) { return abrirDB().then((db) => new Promise((ok) => { if (!db) return ok(H.mem.slice(0, n || 20)); try { const out = [], r = db.transaction('buscas').objectStore('buscas').openCursor(null, 'prev'); r.onsuccess = () => { const c = r.result; if (c && out.length < (n || 20)) { out.push(c.value); c.continue(); } else ok(out); }; r.onerror = () => ok(H.mem.slice(0, n || 20)); } catch (e) { ok(H.mem.slice(0, n || 20)); } })); }

  /* ─────────────────────────── interface ─────────────────────────── */
  const CSS = '.buscadorTela{font:14px system-ui,sans-serif;color:#1f2937;background:#fff;height:100%;overflow:auto;padding:12px;box-sizing:border-box}.buscadorTela .logo{font:700 26px system-ui;letter-spacing:-.5px;text-align:center;margin:8px 0 10px}.buscadorTela .logo b:nth-child(1){color:#2563eb}.buscadorTela .logo b:nth-child(2){color:#dc2626}.buscadorTela .logo b:nth-child(3){color:#f59e0b}.buscadorTela .logo b:nth-child(4){color:#16a34a}.buscadorTela form{display:flex;gap:6px}.buscadorTela input{flex:1;min-width:0;padding:9px 12px;border:1px solid #cbd5e1;border-radius:20px;font-size:15px}.buscadorTela button{padding:8px 12px;border:0;border-radius:18px;background:#2563eb;color:#fff;font-weight:600}.buscadorTela .res{margin-top:12px;padding:10px;border-radius:10px;background:#f1f5f9}.buscadorTela .barra{height:6px;border-radius:3px;background:#e2e8f0;margin:6px 0 8px;overflow:hidden}.buscadorTela .barra i{display:block;height:100%}.buscadorTela .sug{display:inline-block;margin:4px 4px 0 0;padding:4px 9px;border-radius:12px;background:#dbeafe;color:#1e40af;cursor:pointer;font-size:12px}.buscadorTela .hist{margin-top:12px;font-size:12px;color:#64748b}.buscadorTela .hist div{padding:3px 0;border-bottom:1px solid #f1f5f9;cursor:pointer}.buscadorTela .mut{color:#64748b;font-size:12px}';
  function corConf(c) { return c >= 80 ? '#16a34a' : c >= LIMIAR ? '#f59e0b' : '#dc2626'; }
  function htmlResultado(r, link) {
    const a = r.analise, c = a.confianca;
    return '<div class="res"><div class="mut">Intenção: <b>' + esc(a.intencao || '—') + '</b> · ' + esc(a.tipo || '') + ' · ' + a.ms + ' ms</div><div class="barra"><i style="width:' + c + '%;background:' + corConf(c) + '"></i></div><div>' + esc(r.texto) + '</div>'
      + (r.extra ? '<div class="mut" style="margin-top:6px">' + esc(r.extra) + '</div>' : '') + (r.sugestoes ? '<div>' + r.sugestoes.map((s) => link ? '<a class="sug" href="http://www.buscador.com/?q=' + encodeURIComponent(s) + '">' + esc(s) + '</a>' : '<span class="sug" data-q="' + esc(s) + '">' + esc(s) + '</span>').join('') + '</div>' : '') + (window.BuscadorDocs363 ? BuscadorDocs363.htmlDocs(r, esc) : '') + '</div>';
  }
  /** Monta o site num elemento (celular / painel): inputs nativos. */
  function montar(el, opc) {
    opc = opc || {}; el.innerHTML = '<style>' + CSS + (window.BuscadorDocs363 ? BuscadorDocs363.CSS : '') + '</style><div class="buscadorTela"><div class="logo"><b>B</b><b>u</b><b>s</b><b>ca</b>dor</div><form><input type="search" placeholder="Pergunte qualquer coisa sobre a cidade…" autocomplete="off"><button>Buscar</button>' + (window.BuscadorDocs363 ? '<label class="av363" title="Mais processamento: vetores de n-gramas, fusão de rankings, expansão da pergunta e uma rede neural pequena treinada no navegador. A resposta fica mais certeira."><input type="checkbox" name="avancada" value="1"' + (BuscadorDocs363.avancada() ? ' checked' : '') + '> Busca avançada</label>' : '') + '</form><div class="saida"></div><div class="hist"></div></div>';
    const q = (s) => el.querySelector(s), inp = q('input'), sai = q('.saida'), hi = q('.hist');
    const pintarHist = () => lerHistorico(8).then((l) => { hi.innerHTML = l.length ? '<b>Buscas recentes</b>' + l.map((x) => '<div data-q="' + esc(x.q) + '">🕘 ' + esc(x.q) + ' <span class="mut">(' + x.confianca + '%)</span></div>').join('') : ''; });
    const buscar = (t) => { if (!t || !t.trim()) return; inp.value = t; const r = responder(t, opc); sai.innerHTML = htmlResultado(r) + (window.Web375 ? Web375.CSSB + '<div class="bu375"><div class="c" style="padding:8px 2px">' + Web375.htmlResultados(t, 'todos') + '</div></div>' : ''); setTimeout(pintarHist, 2200); if (opc.aoResponder) opc.aoResponder(r); };
    q('form').addEventListener('submit', (e) => { e.preventDefault(); buscar(inp.value); });
    const cav = q('input[name=avancada]'); if (cav) cav.addEventListener('change', () => { BuscadorDocs363.definirAvancada(cav.checked); if (inp.value.trim()) buscar(inp.value); });
    /* [375ª J] resultados com links também no celular: a página abre aqui dentro, com volta */
    el.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (!a || !window.Web375 || !sai.contains(a)) return; e.preventDefault(); const h = a.getAttribute('href'); if (Web375.abrir(h)) return; const mq = /^http:\/\/www\.buscador\.com\/\?q=([^&]+)/.exec(h); if (mq) { const pg = +((/[?&]p=(\d+)/.exec(h) || [])[1] || 1); if (pg > 1) { const alvo = a.closest('.c'); alvo.innerHTML = Web375.htmlResultados(decodeURIComponent(mq[1]), 'todos', pg); alvo.scrollIntoView(); } else buscar(decodeURIComponent(mq[1])); return; } if (h.charAt(0) === '#') { const x = sai.querySelector('[id="' + h.slice(1) + '"]'); if (x) x.scrollIntoView(); return; } const p = Web375.porUrl(h); if (!p) return; const ant = sai.innerHTML; sai.innerHTML = '<button type="button" data-volta375>← Voltar</button><div>' + p + '</div>'; sai.querySelector('[data-volta375]').onclick = () => { sai.innerHTML = ant; }; });
    el.addEventListener('click', (e) => { const s = e.target.closest('[data-q]'); if (s) buscar(s.dataset.q); });
    inp.addEventListener('keydown', (e) => e.stopPropagation()); pintarHist();
    return { buscar, input: inp, destruir: () => { el.innerHTML = ''; } };
  }
  /** Página HTML estática (navegador do PC: o formulário tem data-busca e o navegador refaz a busca). */
  function paginaHTML(texto) {
    const head = '<div class="pg"><style>' + CSS.replace(/\.buscadorTela/g, '.pg .buscadorTela') + (window.BuscadorDocs363 ? BuscadorDocs363.CSS : '') + '</style><div class="buscadorTela" style="height:auto"><div class="logo"><b>B</b><b>u</b><b>s</b><b>ca</b>dor</div><form data-busca="1"><input name="q" value="' + esc(texto || '') + '" placeholder="Pergunte qualquer coisa sobre a cidade…"><button>Buscar</button>' + (window.BuscadorDocs363 ? '<label class="av363" title="Mais processamento: vetores de n-gramas, fusão de rankings, expansão da pergunta e uma rede neural pequena treinada no navegador. A resposta fica mais certeira."><input type="checkbox" name="avancada" value="1"' + (BuscadorDocs363.avancada() ? ' checked' : '') + '> Busca avançada</label>' : '') + '</form>';
    if (!texto) return head + '<p class="mut">Ex.: "por que os objetos estão como caixa", "como ligar a impressora", "por que o computador do andar 2 está sem internet", "notícias de hoje", "esconda as paredes".</p></div></div>';
    const r = responder(texto, { origem: 'pc' }); return head + htmlResultado(r, true) + '</div></div>';
  }

  window.SearchEngineInterpreter = { buscarAcervo, analyzeQuery, responder, montar, paginaHTML, tokens, lev, simPal, entidades, intencoes: I, LIMIAR, historico: lerHistorico, diagnostico, comando, noticias, clima };
})();
