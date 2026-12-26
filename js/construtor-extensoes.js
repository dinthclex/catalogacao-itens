/* ============================================================================================================================================
 * js/construtor-extensoes.js — [349ª rodada] 🧩 CONSTRUTOR DE EXTENSÕES: gerar (com um botão) os mapas e a configuração das extensões de
 * navegador a partir do mapa feito no app, com prévia interativa (window.ConstrutorExtensoes349)
 *
 * Pedidos literais: "Sobre a extensão 'extensao-requisitar-servicos' [...] deve ser possível refazê-la clicando em um botão em algum lugar do
 * app que gere as extensões ou mapas para elas. Deve ser possível ocultar as salas dos prédios na geração dos mapas. Por padrão
 * desabilitado." · "Detalhes de nomes como 'Instituto de Física' e outros devem ser possível configurar e os nomes dos passos [...]. As
 * definições de o que é uma sala, deve ser possível fazer. Deve ser possível definir a lista da 'Especificação'. Ainda sim, um único botão
 * deve gerar tudo com configurações pré-definidas." · "Deve ter uma janela interativa para constuir a extensão, as telas (os passos), os
 * botões que vão aparecer e o modo de funcionamento, o mapa que será usado ou na mesma sistemática que no usado na extensão do Znuny
 * (navegável, extremo, completo). Deve ser tão robusto quanto ser possível colocar mais passos, para maior especificação e no outro sentido
 * também (outros institutos, por exemplo). Integrar com o google maps (opcionalmente) ou apenas local (que deve ser o padrão)." · "Esta
 * extensão 'extensao-requisitar-servicos', acabou usando pcs fictícios, deve ser possível gerar tudo de acordo com o mapa feito no app."
 *
 * Causa: o mapa das extensões era um arquivo gerado à parte (mapas/if-navegavel.js) e os nomes/passos do assistente estavam no código; para
 * trocar era preciso baixar o mapa simples e copiar o arquivo à mão, e não havia como mudar nomes, passos e listas.
 *
 * O que faz: janela "🧩 Construtor de extensões" (🧰 Ferramentas do mapa 2D e ➕ › Ferramentas do 3D), com
 *   • ⚡ "Gerar tudo (padrão)": um clique gera, do mapa aberto, os mapas navegável e extremo (e o completo, se marcado) e a configuração do
 *     assistente, com os dispositivos do mapa e os cadastrados (inventário). Com o app aberto por um servidor (PHP ou Node), grava direto
 *     nas pastas extensoes/extensao-znuny e extensoes/extensao-requisitar-servicos; por file:/// baixa um .zip com as mesmas pastas, para
 *     descompactar por cima da pasta do app;
 *   • abas para montar a extensão: 🏷️ nomes e passos (título, nome do instituto, nome de cada passo, passos a mais com as opções),
 *     🚪 salas (o que conta como sala, juntar mesa, ocultar salas), 📋 especificação (a lista de problemas por tipo de equipamento),
 *     🏛️ institutos e mapa (outros institutos — cada um com um mapa do app —, versão do mapa, barra de detalhe, Google Maps opcional),
 *     🔘 botões e modo (quais botões aparecem; transições de câmera);
 *   • PRÉVIA ao lado: o próprio assistente da extensão, rodando com o mapa aberto e a configuração da janela (muda na hora).
 *   A configuração fica guardada no app (construtorExt349) e vai para a extensão como config-assistente.js.
 * JavaScript global puro; funciona em file:/// (gera o .zip) e por servidor (grava direto).
 * ========================================================================================================================================== */
/* [362ª, lote J] Pedidos (verbatim, resumidos): excluir os passos e restaurá-los ("Deve haver um botão para restaurar os passos"); 'Instituto' →
 * 'Unidade' na janela toda; "Unidade > Edificação > Ambiente > Posto de trabalho > Categoria / Serviço"; a abordagem em dois eixos — "Árvore de
 * Localização (Onde): Unidade > Bloco > Ambiente > Posto (opcional) e Catálogo de Serviços (O quê): Área Responsável > Categoria > Serviço / Ativo
 * (Exemplo: TI > Hardware > Computador não liga)"; o 'Descrição' com ou sem o passo 6, podendo aparecer ou não na barra acima da prévia; mais
 * generalista ('sistema de chamados' no lugar das citações do Znuny); interface mais simples; qualidade do mapa (texturas, sombra, efeitos)
 * pelas Configurações 3D; "+ Unidade" mostrando o outro mapa na prévia; arrastar os passos para reordenar (como no '👁️' › ⠿).
 * O que mudou: aba "🧭 Passos" refeita — escolha do modelo (clássico ou dois eixos), duas listas (📍 Onde e 🧾 O quê) com 🗑 excluir, ↺ voltar e
 * "↺ Restaurar os passos", ⠿ arrastar no "O quê" (o "Onde" segue a hierarquia do mapa: unidade › edificação › ambiente › posto), o catálogo de
 * serviços (uma linha "Área > Categoria > Serviço") e o passo final "Descrição" com a opção de mostrar na barra. Os nomes antigos de fábrica
 * guardados no app viram os novos. A prévia recebe os mapas das outras unidades. "🎨 Qualidade do mapa" (texturas, sombras, efeitos) aqui e
 * nas Configurações 3D (qualidadeExt362), lida pelo visualizador leve das extensões. */
(function () {
  'use strict';
  if (window.ConstrutorExtensoes349) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const MS = () => window.MapaSimples342, SV = () => window.ServidorApp, temServidor = () => !!(SV() && SV().url);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo, ms) => { try { Utils.toast(t, { type: tipo || 'info', duration: ms || 3500 }); } catch (e) { /* ignora */ } };
  const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'mapa';
  const mapaAberto = () => (window.View3D && View3D._container && View3D._container.isConnected && View3D._map) || (window.MapView && MapView._map) || (window.View3D && View3D._map) || null;
  const GRUPOS = [['pc', '🖥️ PC, notebook, servidor'], ['monitor', '🖵 Monitor'], ['impressora', '🖨️ Impressora'], ['projetor', '📽️ Projetor'], ['rede', '📶 Rede (switch, roteador, rack)'], ['telefone', '☎️ Telefone'], ['outro', '📦 Outro']];
  const ESPEC_PAD = {
    pc: [['Não liga', 'manuten equip'], ['Lento ou travando', 'manuten equip'], ['Monitor sem imagem', 'manuten equip'], ['Teclado ou mouse não funciona', 'manuten equip'], ['Sem rede / sem Internet', 'rede'], ['Programa ou sistema com erro', 'software programa acesso comput'], ['Acesso de usuário (senha, conta)', 'acesso conta senha'], ['Instalar ou atualizar programa', 'software instala'], ['Problema com impressão', 'impress manuten equip'], ['Outro', '']],
    monitor: [['Sem imagem', 'manuten equip'], ['Imagem com defeito', 'manuten equip'], ['Cabo ou conexão', 'manuten equip'], ['Outro', '']],
    impressora: [['Não imprime', 'impress manuten equip'], ['Papel atolado', 'impress manuten equip'], ['Toner ou tinta', 'impress manuten equip'], ['Impressão com falhas', 'impress manuten equip'], ['Não aparece na rede', 'rede'], ['Outro', '']],
    projetor: [['Não liga', 'manuten equip'], ['Sem imagem', 'manuten equip apresenta'], ['Imagem fraca ou com defeito', 'manuten equip'], ['Cabo ou conexão', 'apresenta manuten'], ['Preciso de apoio numa apresentação', 'apresenta videoconfer'], ['Outro', '']],
    rede: [['Ponto de rede sem sinal', 'rede'], ['Wi-Fi fraco ou fora do ar', 'rede'], ['Equipamento de rede desligado', 'rede'], ['Outro', 'rede']],
    telefone: [['Sem linha', 'telefon rede'], ['Ramal não funciona', 'telefon rede'], ['Outro', '']],
    outro: [['Não funciona', 'manuten equip'], ['Outro', '']],
  };
  const CATALOGO_PAD = ['TI > Hardware > Computador não liga', 'TI > Hardware > Computador lento ou travando', 'TI > Hardware > Monitor sem imagem', 'TI > Hardware > Teclado, mouse ou periférico',
    'TI > Rede e Internet > Sem rede / sem Internet', 'TI > Rede e Internet > Wi-Fi fraco ou fora do ar', 'TI > Rede e Internet > Ponto de rede sem sinal', 'TI > Software e sistemas > Programa ou sistema com erro',
    'TI > Software e sistemas > Instalar ou atualizar programa', 'TI > Software e sistemas > Acesso, conta ou senha', 'TI > Impressão > Não imprime', 'TI > Impressão > Papel atolado', 'TI > Impressão > Toner ou tinta',
    'TI > Telefonia > Sem linha', 'TI > Telefonia > Ramal não funciona', 'TI > Audiovisual > Projetor ou TV sem imagem', 'TI > Audiovisual > Apoio em apresentação ou videoconferência',
    'Manutenção predial > Elétrica > Tomada sem energia', 'Manutenção predial > Elétrica > Lâmpada queimada', 'Manutenção predial > Elétrica > Disjuntor desarmando', 'Manutenção predial > Hidráulica > Vazamento',
    'Manutenção predial > Hidráulica > Entupimento', 'Manutenção predial > Ar-condicionado > Não gela', 'Manutenção predial > Ar-condicionado > Pingando água', 'Manutenção predial > Ar-condicionado > Barulho ou cheiro',
    'Manutenção predial > Civil e marcenaria > Porta ou fechadura', 'Manutenção predial > Civil e marcenaria > Infiltração ou goteira', 'Manutenção predial > Civil e marcenaria > Móvel quebrado',
    'Limpeza e conservação > Limpeza > Limpeza do ambiente', 'Limpeza e conservação > Limpeza > Coleta de lixo', 'Limpeza e conservação > Materiais > Reposição de papel, sabonete…',
    'Segurança > Acesso > Chaves ou cartão de acesso', 'Segurança > Monitoramento > Câmera sem imagem', 'Segurança > Monitoramento > Alarme disparando'];
  const NOMES_MODELO = { classico: { instituto: 'Unidade', predio: 'Edificação', sala: 'Ambiente', mesa: 'Posto de trabalho', espec: 'Categoria', servico: 'Serviço' }, eixos: { instituto: 'Unidade', predio: 'Bloco', sala: 'Ambiente', mesa: 'Posto', area: 'Área responsável', categoria: 'Categoria', item: 'Serviço / Ativo', servico: 'Serviço no sistema de chamados' } };
  const NOMES_ANTIGOS = { instituto: 'Instituto', predio: 'Prédio', sala: 'Sala', mesa: 'Mesa / Equipamento', espec: 'Especificação' };   /* fábrica até a 361ª: viram os novos */
  /* [363ª, lote J] "As pastas técnicas devem ser geradas de acordo com o sistema escolhido (Znuny, CAU ou outro). Pesquise sobre sistemas de
   * chamados gratuitos [...] coloque como opções" — sistemas de chamados livres mais usados em empresas, prédios administrativos e
   * universidades (ver assets/pesquisas, nota 230). Antes a pasta técnica era sempre extensoes/extensao-znuny. [id, nome, pasta, como ligar] */
  const SISTEMAS363 = [
    ['znuny', 'Znuny (sucessor do OTRS Community)', 'extensao-znuny', 'a extensão de navegador "Mapa e inventário de rede" entra nas telas do Znuny (painel do mapa no chamado e no item da CMDB).'],
    ['otobo', 'OTOBO (outro sucessor do OTRS)', 'extensao-otobo', 'mesma família do Znuny (telas parecidas): use o visualizador e importe o inventário; a extensão do Znuny pode servir com ajustes de endereço.'],
    ['glpi', 'GLPI (chamados + inventário/CMDB)', 'extensao-glpi', 'o GLPI tem inventário próprio: importe o inventario-sistema.csv e ponha o link do visualizador nas categorias ou na base de conhecimento.'],
    ['osticket', 'osTicket', 'extensao-osticket', 'sem inventário próprio: use o visualizador como página à parte e ponha o link nos tópicos de ajuda (Help Topics).'],
    ['zammad', 'Zammad', 'extensao-zammad', 'use o visualizador como página à parte e ponha o link num texto pronto (text module) ou na base de conhecimento.'],
    ['rt', 'Request Tracker (RT)', 'extensao-request-tracker', 'use o visualizador como página à parte; o inventário em CSV pode ir para os ativos (Assets) do RT.'],
    ['freescout', 'FreeScout', 'extensao-freescout', 'use o visualizador como página à parte, com o link nas respostas prontas.'],
    ['cau', 'CAU (central de atendimento da instituição)', 'extensao-cau', 'sistema próprio da instituição: use o visualizador como página à parte e o inventário em CSV.'],
    ['outro', 'Outro (nome abaixo)', '', 'use o visualizador como página à parte e o inventário em CSV.'],
  ];
  const pastaTecnica = (c) => { const s = SISTEMAS363.find((x) => x[0] === (c && c.sistema)) || SISTEMAS363[0]; return s[0] === 'outro' ? 'extensao-' + (slug((c && c.sistemaNome) || 'outro-sistema') || 'outro-sistema') : s[2]; };
  const sistemaDe = (c) => SISTEMAS363.find((x) => x[0] === (c && c.sistema)) || SISTEMAS363[0];
  /* [363ª, J] nível de detalhe de cada objeto no mapa gerado: '' (segue a versão), 'caixa' (uma caixa só, também no Completo) ou 'oculto' */
  const lodDe = (o, c) => ((c && c.lodIds) || {})[o.id] || ((c && c.lodTipos) || {})[o.tipo] || '';
  const lodCaixaIds = (m, c) => { const r = {}; (m && m.objects || []).forEach((o) => { if (lodDe(o, c) === 'caixa') r[o.id] = 1; }); return r; };
  const USAR_PAD = { salas: true, posto: true, mesa: true, espec: true, area: true, categoria: true, servico: true, descricao: true };
  const padrao = () => ({
    versao: 1, titulo: 'Requisitar serviços pelo mapa', instituto: '', modelo: 'classico', catalogo: CATALOGO_PAD.slice(), ordemOque: [],
    passos: { campus: 'Instituição', instituto: 'Unidade', predio: 'Edificação', sala: 'Ambiente', mesa: 'Posto de trabalho', espec: 'Categoria', servico: 'Serviço', area: 'Área responsável', categoria: 'Categoria', item: 'Serviço / Ativo', descricao: 'Descrição' },
    usar: Object.assign({}, USAR_PAD),
    sala: { areaMin: 0, areaMax: 0, soComNome: false, andarInteiro: true, distPosto: 0.8, agrupar: 'distancia', prefixoPredio: 'Prédio' },
    especificacao: JSON.parse(JSON.stringify(ESPEC_PAD)), extras: [], institutos: [], googleMaps: { ativo: false, embutir: false },
    botoes: { andares: true, voltar: true, recomecar: true, dados: true, outraPessoa: true, copiar: true, abrirServico: true, zoom: true },
    mapa: 'navegavel', detalhe: null, transicoes: true, salasOcultas: [], semBotao: [], grupoTipo: {}, nomesEspec: {},
    objSalas: {},   /* [358ª] o que aparece em cada sala: { '<prédio|andar|sala>' ou '*': { g: { '<grupo>': 0 }, o: { '<id>': 0|1 } } } — só da geração */
    /* só da geração (não vão para a extensão) */
    gerar: { znuny: true, requisitar: true, navegavel: true, extremo: true, completo: false, ocultarSalas: false, inventario: true },
    /* [363ª, J] sistema de chamados (nome e conteúdo da pasta técnica) e nível de detalhe por tipo/objeto (janela 📋 LOD por objeto) — só da geração */
    sistema: 'znuny', sistemaNome: '', lodTipos: {}, lodIds: {},
  });
  function config() {
    const p = padrao(), g = cfg().construtorExt349; if (!g || typeof g !== 'object') return p;
    const o = Object.assign(p, JSON.parse(JSON.stringify(g)));
    ['passos', 'usar', 'sala', 'googleMaps', 'botoes', 'gerar'].forEach((k) => { o[k] = Object.assign(padrao()[k], g[k] || {}); });
    o.especificacao = Object.assign(JSON.parse(JSON.stringify(ESPEC_PAD)), g.especificacao || {}); o.extras = Array.isArray(g.extras) ? o.extras : []; o.institutos = Array.isArray(g.institutos) ? o.institutos : [];
    Object.keys(NOMES_ANTIGOS).forEach((k) => { if (o.passos[k] === NOMES_ANTIGOS[k]) o.passos[k] = padrao().passos[k]; });   /* [362ª] nomes antigos de fábrica → novos */
    if (o.titulo === 'Requisitar serviços de TI pelo mapa') o.titulo = padrao().titulo;
    o.modelo = g.modelo === 'eixos' ? 'eixos' : 'classico'; o.catalogo = Array.isArray(g.catalogo) && g.catalogo.length ? g.catalogo.map(String) : CATALOGO_PAD.slice(); o.ordemOque = Array.isArray(g.ordemOque) ? g.ordemOque.map(String) : [];
    o.extras.forEach((x, i) => { if (!x.id) x.id = 'e' + i + Date.now().toString(36).slice(-3); });
    o.salasOcultas = Array.isArray(g.salasOcultas) ? g.salasOcultas : []; o.semBotao = Array.isArray(g.semBotao) ? g.semBotao : []; o.grupoTipo = g.grupoTipo && typeof g.grupoTipo === 'object' ? g.grupoTipo : {}; o.nomesEspec = g.nomesEspec && typeof g.nomesEspec === 'object' ? g.nomesEspec : {}; o.objSalas = g.objSalas && typeof g.objSalas === 'object' ? g.objSalas : {};
    o.lodTipos = g.lodTipos && typeof g.lodTipos === 'object' ? g.lodTipos : {}; o.lodIds = g.lodIds && typeof g.lodIds === 'object' ? g.lodIds : {}; o.sistema = SISTEMAS363.some((x) => x[0] === g.sistema) ? g.sistema : 'znuny';   /* [363ª, J] */
    return o;
  }
  /* palavras para achar o serviço da página pelo título, deduzidas do texto do problema */
  function pistasDe(t) { const n = String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/rede|internet|wi-?fi|sinal|ponto/.test(n)) return 'rede'; if (/impress|papel|toner|tinta/.test(n)) return 'impress manuten equip'; if (/senha|conta|acesso|login/.test(n)) return 'acesso conta senha';
    if (/program|software|sistema|instal|atualiz/.test(n)) return 'software instala'; if (/apresenta|videoconf/.test(n)) return 'apresenta videoconfer'; if (/telefon|ramal|linha/.test(n)) return 'telefon rede'; if (/^outro/.test(n)) return ''; return 'manuten equip'; }
  const mapasPrevia = {};
  const qualidade = () => { const q = cfg().qualidadeExt362 || {}; return { texturas: q.texturas !== false, sombras: q.sombras !== false, efeitos: q.efeitos !== false }; };
  const ckQ = () => { const q = qualidade(); return '<div class="linha">' + [['texturas', '🧱 Texturas (piso, tijolo, telha, grama, madeira)'], ['sombras', '🌗 Sombras (cantos e sombra dos prédios no chão)'], ['efeitos', '✨ Efeitos (luz do sol, contraste, névoa)']].map(([k, t]) => '<label class="k" style="margin:2px 10px 2px 0"><input type="checkbox" data-q="' + k + '"' + (q[k] ? ' checked' : '') + '><span>' + t + '</span></label>').join('') + '</div>'; };
  let C = null, J = null, aba = 'gerar', tGrava = null, tPrev = null, mapasApp = [], previaPronta = false, mapaPrevia = null;
  function guardar() { clearTimeout(tGrava); tGrava = setTimeout(() => { try { MapConfig.set({ construtorExt349: JSON.parse(JSON.stringify(C)) }); } catch (e) { /* ignora */ } }, 500); previa(); }
  /* o que vai para a extensão (sem as opções de geração) */
  function configDaExtensao(c, institutosIds) {
    const o = JSON.parse(JSON.stringify(c)); delete o.gerar; delete o.arvore365; delete o.objSalas; delete o.lodTipos; delete o.lodIds; delete o.sistemaNome; const m = mapaAberto();
    if (!o.instituto) o.instituto = (m && m.nome) || '';
    o.passos = Object.assign({}, o.passos, { instituto: o.instituto });   /* [350ª] o passo 1 é o próprio nome da unidade */
    o.catalogo = (o.catalogo || []).map((l) => String(l).split('>').map((t) => t.trim())).filter((x) => x.length >= 3 && x[0] && x[1] && x[2]).map((x) => [x[0], x[1], x.slice(2).join(' > ')]);
    o.ordemOque = (o.ordemOque || []).map((k) => ((o.extras || []).some((x) => x.id === k) ? 'x_' + String(k).replace(/[^a-z0-9]/gi, '') : k));
    o.institutos = (o.institutos || []).filter((x) => x && x.nome && x.mapaApp).map((x, i) => ({ nome: x.nome, mapa: (institutosIds && institutosIds[i]) || slug(x.nome) + '-navegavel', endereco: x.endereco || '', lat: x.lat === '' ? null : x.lat, lng: x.lng === '' ? null : x.lng }));
    return o;
  }
  const textoConfig = (o) => '/* extensao-requisitar-servicos/config-assistente.js — configuração do assistente (nomes, passos, listas, botões, mapa).\n * Arquivo GERADO pelo app catalogacao-itens (🧩 Construtor de extensões) em ' + new Date().toISOString() + '. O que faltar aqui vale o padrão do assistente. */\nwindow.CONFIG_ASSISTENTE349 = ' + JSON.stringify(o, null, 2) + ';\n';

  /* ── geração ── */
  async function itensDoApp() { try { return window.DB && DB.getAllItems ? await DB.getAllItems() : []; } catch (e) { return []; } }
  /* [363ª, J] pasta técnica de outro sistema de chamados (GLPI, osTicket, Zammad…): o visualizador do mapa como página à parte (copiado da
   * pasta do Znuny, que é a mesma página sem o script que entra nas telas do Znuny), o inventário em CSV e um LEIA-ME com o jeito de ligar
   * o mapa a esse sistema. Aberto por file:/// o navegador não deixa ler os arquivos do visualizador: o LEIA-ME diz quais copiar. */
  const VISUALIZADOR363 = ['visualizador.html', 'visualizador.css', 'js/guarda-dados.js', 'js/inventario-rede.js', 'js/mapa-simples-exportar.js', 'js/visualizador-leve.js', 'js/painel-mapa.js', 'mapas/exemplo-dispositivos.js'];
  async function pastaDoSistema(c, m, pasta, por) {
    const S = sistemaDe(c), nomeS = S[0] === 'outro' ? (c.sistemaNome || 'outro sistema') : S[1].split(' (')[0], faltam = [];
    for (const f of VISUALIZADOR363) {
      let t = null; try { const r = await fetch('extensoes/extensao-znuny/' + f, { cache: 'no-store' }); if (r.ok) t = await r.text(); } catch (e) { t = null; }
      if (t) por(pasta, f, t); else faltam.push(f);
    }
    let disp = []; try { disp = (MS().gerar(m, { modo: 'extremo', itens: await itensDoApp(), inventario: c.gerar.inventario !== false ? (m.inventarioRede344 || []) : undefined }).dispositivos || []); } catch (e) { disp = []; }
    const cel = (v) => { const t = String(v == null ? '' : v); return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const R = (window.InventarioRede342 && InventarioRede342.ROTULO) || {};
    const csv = '\ufeff' + [['nome', 'tipo', 'patrimonio', 'marca', 'modelo', 'serie', 'ip', 'mac', 'mascara', 'gateway', 'predio', 'rack', 'x', 'y', 'z', 'observacao']].concat(disp.map((d) => { const r = d.rede || {}; return [d.nome, R[d.tipo] || d.tipo, d.patrimonio, d.marca, d.modelo, d.serie, r.ip, r.mac, r.mascara, r.gateway, d.predio, d.ligacao && d.ligacao.rack, d.x, d.y, d.z, d.obs]; })).map((l) => l.map(cel).join(';')).join('\r\n') + '\r\n';
    por(pasta, 'inventario-sistema.csv', csv);
    por(pasta, 'LEIA-ME-' + (S[0] === 'outro' ? 'sistema' : S[0]) + '.txt', ['Pasta técnica do catalogacao-itens para: ' + nomeS, 'Gerada pelo 🧩 Construtor de extensões em ' + new Date().toLocaleString('pt-BR') + ', a partir do mapa "' + (m.nome || '') + '".', '',
      'O que tem aqui:', '  mapas\\if-*.js            o mapa (versões escolhidas em 🎨 Qualidade do mapa gerado)', '  visualizador.html         o mapa 3D leve com o inventário (abre direto no navegador, sem instalar nada)', '  inventario-sistema.csv    os equipamentos (nome, tipo, patrimônio, IP, MAC…), separado por ponto e vírgula, para importar no sistema', '',
      'Como ligar ao ' + nomeS + ':', '  ' + S[3], '  Para todos os usuários verem o mapa, copie esta pasta para um servidor da intranet e use o endereço de visualizador.html nos links.', '',
      'A extensão de navegador que entra nas telas do chamado foi feita para o Znuny (pasta extensoes\\extensao-znuny). Para os outros sistemas',
      'esta pasta traz o mapa como página à parte: o ' + nomeS + ' continua com as telas dele e o link leva ao mapa.',
      faltam.length ? '\r\nATENÇÃO: o navegador não conseguiu ler estes arquivos do visualizador (com o app aberto direto do disco, file:///, ele não deixa); copie-os de\r\nextensoes\\extensao-znuny para esta pasta:\r\n' + faltam.map((f) => '  ' + f.replace(/\//g, '\\')).join('\r\n') : ''].join('\r\n') + '\r\n');
    return faltam;
  }
  async function gerar(c, aoProgresso) {
    const prog = (t) => { if (aoProgresso) aoProgresso(t); };
    const m = mapaAberto(); if (!m) throw new Error('abra um mapa antes'); if (!MS()) throw new Error('o gerador do mapa simples não carregou');
    const G = c.gerar, itens = await itensDoApp(), nome = c.instituto || m.nome || 'Mapa', base = { itens, nome, salasOcultas: c.salasOcultas || [], ocultarSalas: !!G.ocultarSalas, inventario: G.inventario !== false ? (m.inventarioRede344 || []) : undefined, ocultarIds: ocultosDe(m, c) /* [358ª] */, lodCaixaIds: lodCaixaIds(m, c) /* [363ª, J] */ };
    const arquivos = [], resumo = [];
    const por = (ext, caminho, texto) => arquivos.push({ ext, caminho, texto });
    const modos = ['navegavel', 'extremo', 'completo'].filter((k) => G[k] || c.mapa === k /* [363ª, J] a versão escolhida em 🎨 Qualidade sempre sai */ || (k === 'navegavel' && G.requisitar));
    const pasta = pastaTecnica(c), znuny = pasta === 'extensao-znuny';   /* [363ª, J] pasta técnica conforme o sistema de chamados */
    for (const modo of modos) {
      prog('gerando o mapa ' + modo + '…'); await new Promise((r) => setTimeout(r, 30));
      let ms = null;
      if (modo === 'completo' && window.MapaComoEsta347 && MapaComoEsta347.gerarComoEsta) { try { const r = await MapaComoEsta347.gerarComoEsta((a, t) => prog('montando o 3D para o completo… ' + Math.round(100 * (t ? a / t : 0)) + ' %'), { nome, ocultarSalas: base.ocultarSalas, inventario: base.inventario, ocultarIds: base.ocultarIds, lodCaixaIds: base.lodCaixaIds }); ms = r && r.ms; } catch (e) { console.warn('[Construtor349] completo como está', e); } }
      if (!ms) ms = MS().gerar(m, Object.assign({ modo }, base));
      const js = MS().comoJs(ms), e = ms.estatisticas || {};
      resumo.push(modo + ': ' + (ms.predios || []).length + ' prédio(s), ' + (ms.salas || []).length + ' sala(s), ' + (ms.dispositivos || []).length + ' dispositivo(s), ' + ((e.caixasPerto || 0) + (e.caixasLonge || 0)).toLocaleString('pt-BR') + ' caixas');
      if (G.znuny && (G[modo] || modo === c.mapa)) por(pasta, 'mapas/' + js.nome, js.texto);
      if (G.requisitar && (modo === 'navegavel' || modo === c.mapa)) por('extensao-requisitar-servicos', 'mapas/' + js.nome, js.texto);
    }
    /* outras unidades: um mapa navegável por unidade, do mapa do app escolhido para cada uma */
    const ids = [];
    if (G.requisitar) for (const [i, it] of (c.institutos || []).filter((x) => x && x.nome && x.mapaApp).entries()) {
      prog('gerando o mapa de ' + it.nome + '…'); let mi = null; try { mi = it.mapaApp === m.id ? m : await DB.getMap(it.mapaApp); } catch (e) { mi = null; }
      if (!mi) { resumo.push('⚠ ' + it.nome + ': o mapa escolhido não está mais no app'); ids[i] = null; continue; }
      const ms = MS().gerar(mi, { modo: 'navegavel', itens, nome: it.nome, ocultarSalas: base.ocultarSalas, inventario: G.inventario !== false ? (mi.inventarioRede344 || []) : undefined }), id = slug(it.nome) + '-navegavel', js = MS().comoJs(ms, id);
      ids[i] = id; por('extensao-requisitar-servicos', 'mapas/' + js.nome, js.texto); resumo.push(it.nome + ': ' + (ms.predios || []).length + ' prédio(s), ' + (ms.salas || []).length + ' sala(s)');
    }
    if (G.requisitar) por('extensao-requisitar-servicos', 'config-assistente.js', textoConfig(configDaExtensao(c, ids)));
    if (!arquivos.length) throw new Error('nada marcado para gerar');
    if (G.znuny && !znuny) { prog('montando a pasta ' + pasta + '…'); await pastaDoSistema(c, m, pasta, por); }
    /* saída: servidor grava direto; file:/// baixa um .zip com as pastas */
    if (temServidor() && (znuny || !G.znuny)) {   /* [363ª, J] o servidor só grava nas pastas extensao-znuny e extensao-requisitar-servicos: outro sistema sai no .zip */
      const feitos = [];
      for (const a of arquivos) { prog('gravando ' + a.ext + '/' + a.caminho + '…'); const r = await SV().post({ acao: 'gravar-arquivo-extensao', extensao: a.ext, caminho: a.caminho, texto: a.texto }, { prazo: 180000 }); if (!r || !r.ok) throw new Error((r && r.erro) || 'o servidor não gravou ' + a.caminho); feitos.push(r.arquivo); }
      return { modo: 'servidor', arquivos: feitos, resumo };
    }
    prog('compactando…');
    if (!window.JSZip) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/jszip.min.js'; s.onload = ok; s.onerror = () => ko(new Error('não carregou lib/jszip.min.js')); document.head.appendChild(s); });
    const z = new JSZip(); arquivos.forEach((a) => z.file('extensoes/' + a.ext + '/' + a.caminho, a.texto));
    z.file('LEIA-ME-extensoes.txt', 'Arquivos gerados pelo 🧩 Construtor de extensões do catalogacao-itens em ' + new Date().toLocaleString('pt-BR') + '.\r\n\r\nComo usar: descompacte este .zip DENTRO da pasta do app (a que tem o index.html), deixando substituir os arquivos das pastas\r\nextensoes\\' + pasta + ' e extensoes\\extensao-requisitar-servicos. Depois recarregue a extensão no navegador (chrome://extensions › ⟳).\r\n\r\nArquivos:\r\n' + arquivos.map((a) => '  extensoes\\' + a.ext + '\\' + a.caminho.replace(/\//g, '\\')).join('\r\n') + '\r\n\r\n' + resumo.join('\r\n') + '\r\n');
    const blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'extensoes-geradas-' + slug(nome) + '.zip'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
    return { modo: 'zip', arquivos: arquivos.map((x) => 'extensoes/' + x.ext + '/' + x.caminho), resumo, nome: a.download };
  }

  /* ── prévia: o próprio assistente, com o mapa aberto e a configuração da janela ── */
  const SERVICOS_PREVIA = [{ titulo: 'Manutenção de Equipamentos de Informática', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-1', resumo: '' }, { titulo: 'Manutenção de Redes de Computadores', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-2', resumo: '' }, { titulo: 'Instalação de Software', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-3', resumo: '' }, { titulo: 'Impressão', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-4', resumo: '' }];
  function previa(novoMapa) {
    clearTimeout(tPrev); tPrev = setTimeout(async () => {
      const fr = J && J.el.querySelector('iframe.ce349-previa'); if (!fr || !fr.contentWindow || !previaPronta) return;
      const m = mapaAberto(); if (!m || !MS()) return;
      const chave = m.id + '|' + (m.atualizadoEm || '') + '|' + (window.ExtNomes354 ? ExtNomes354.assinatura(m.id) : '') /* [354ª] nomes trocados */ + '|' + C.mapa + '|' + !!C.gerar.ocultarSalas + '|' + (C.instituto || '') + '|' + (C.gerar.inventario !== false) + '|' + ocultosDe(m, C).join(',') /* [358ª] */ + '|' + JSON.stringify(qualidade()) + '|' + JSON.stringify([C.lodTipos, C.lodIds]) /* [363ª, J] */;
      if (!mapaPrevia || mapaPrevia.chave !== chave) { const modo = C.mapa === 'extremo' || C.mapa === 'completo' ? C.mapa : 'navegavel'; mapaPrevia = { chave, ms: MS().gerar(m, { modo, itens: await itensDoApp(), nome: C.instituto || m.nome, ocultarIds: ocultosDe(m, C), lodCaixaIds: lodCaixaIds(m, C), ocultarSalas: !!C.gerar.ocultarSalas, inventario: C.gerar.inventario !== false ? (m.inventarioRede344 || []) : undefined }) }; novoMapa = true; }
      /* [362ª] as outras unidades entram na prévia com os seus mapas (antes a lista ia vazia e o mapa escolhido não aparecia) */
      const unid = (C.institutos || []).filter((x) => x && x.nome && x.mapaApp), mapas = {}, ids = [];
      for (const it of unid) { const id = slug(it.nome) + '-navegavel'; ids.push(id); if (it.mapaApp === m.id) { mapas[id] = mapaPrevia.ms; continue; } const ch2 = it.mapaApp; if (!mapasPrevia[ch2]) { try { const mi = await DB.getMap(it.mapaApp); if (mi) mapasPrevia[ch2] = MS().gerar(mi, { modo: 'navegavel', itens: await itensDoApp(), nome: it.nome, inventario: true }); } catch (e) { /* ignora */ } } if (mapasPrevia[ch2]) mapas[id] = mapasPrevia[ch2]; }
      const c = configDaExtensao(C, ids); c.institutos = (c.institutos || []).filter((x) => mapas[x.mapa]);
      try { fr.contentWindow.postMessage({ rs349: 'config', config: c, mapa: novoMapa ? mapaPrevia.ms : null, mapas, servicos: SERVICOS_PREVIA, passo: 0 }, '*'); } catch (e) { /* ignora */ }
    }, 350);
  }
  window.addEventListener('message', (ev) => { const fr = J && J.el.querySelector('iframe.ce349-previa'); if (!fr || ev.source !== fr.contentWindow) return; if (ev.data && ev.data.rs349 === 'pronto') { previaPronta = true; mapaPrevia = null; previa(true); } });

  /* ── a janela ── */
  function estilo() {
    if (document.getElementById('ce349-css')) return; const s = document.createElement('style'); s.id = 'ce349-css';
    s.textContent = '.ce349{position:fixed;left:50%;top:4%;transform:translateX(-50%);z-index:10055;width:min(1240px,98vw);height:min(92vh,860px);display:flex;flex-direction:column;background:var(--bg-elev-1,#1f242b);color:var(--text,#e6e9ee);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.55);font-size:13px}'
      + '.ce349 .cCab{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move;user-select:none}.ce349 .cSub{font-size:12px;color:var(--text-dim,#9aa4b2)}'
      + '.ce349 .cMeio{flex:1;display:flex;min-height:0}.ce349 .cEsq{width:480px;max-width:50%;display:flex;flex-direction:column;border-right:1px solid var(--border,#3a4250);min-height:0}.ce349 .cDir{flex:1;display:flex;flex-direction:column;min-width:0}'
      + '.ce349 .cAbas{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px;border-bottom:1px solid var(--border,#3a4250)}.ce349 .cAbas button{background:transparent;color:inherit;border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 8px;cursor:pointer;font:inherit}.ce349 .cAbas button.on{background:var(--accent,#4f8cff);color:#fff;border-color:var(--accent,#4f8cff)}'
      + '.ce349 .cCorpo{flex:1;overflow:auto;padding:10px 12px}.ce349 h4{margin:12px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-dim,#9aa4b2)}.ce349 h4:first-child{margin-top:0}'
      + '.ce349 label.c{display:grid;grid-template-columns:170px 1fr;gap:8px;align-items:center;margin:4px 0}.ce349 label.k{display:flex;gap:6px;align-items:flex-start;margin:4px 0}.ce349 input[type=text],.ce349 input[type=number],.ce349 select,.ce349 textarea{background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:4px 7px;font:inherit;width:100%;box-sizing:border-box}.ce349 textarea{min-height:92px;font:12px/1.4 ui-monospace,Consolas,monospace}.ce349 input[type=number]{width:90px}'
      + '.ce349 .dica{font-size:12px;color:var(--text-dim,#9aa4b2);margin:2px 0 6px}.ce349 .cartao{border:1px solid var(--border,#3a4250);border-radius:8px;padding:8px;margin:6px 0}.ce349 .linha{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0}'
      + '.ce349 .cRod{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-top:1px solid var(--border,#3a4250)}.ce349 .cRod .msg{flex:1;min-width:160px;font-size:12px;color:var(--text-dim,#9aa4b2)}'
      + '.ce349 iframe.ce349-previa{flex:1;border:0;width:100%;background:#bcd3ea}.ce349 .cDirCab{padding:6px 10px;font-size:12px;color:var(--text-dim,#9aa4b2);border-bottom:1px solid var(--border,#3a4250)}.ce349 pre.log{white-space:pre-wrap;font:12px/1.45 ui-monospace,Consolas,monospace;background:var(--bg,#171a1f);border:1px solid var(--border,#3a4250);border-radius:6px;padding:8px;max-height:220px;overflow:auto}'
      + '.ce349.ce363lod{left:auto;right:2%;top:8%;transform:none;width:min(520px,96vw);height:min(80vh,720px);z-index:10056}.ce363lod .lTipo{border-bottom:1px solid var(--border,#3a4250);padding:2px 0}.ce363lod select{width:auto!important;max-width:180px}'
      + '@media (max-width:900px){.ce349 .cMeio{flex-direction:column}.ce349 .cEsq{width:100%;max-width:none;border-right:0;border-bottom:1px solid var(--border,#3a4250);max-height:55%}}';
    document.head.appendChild(s);
  }
  const ck = (rot, caminho, dica) => { const v = caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), C); return '<label class="k"><input type="checkbox" data-c="' + caminho + '"' + (v ? ' checked' : '') + '><span>' + rot + (dica ? '<br><span class="dica">' + dica + '</span>' : '') + '</span></label>'; };
  const tx = (rot, caminho, ph, tipo) => { const v = caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), C); return '<label class="c"><span>' + rot + '</span><input type="' + (tipo || 'text') + '" data-c="' + caminho + '" value="' + esc(v == null ? '' : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (tipo === 'number' ? ' step="any"' : '') + '></label>'; };
  /* [362ª] 🧭 Passos: modelo, duas listas (Onde fixa na ordem do mapa; O quê arrastável), excluir/voltar/restaurar, catálogo, descrição */
  function passosOque() {
    const U = C.usar, base = C.modelo === 'eixos' ? ['area', 'categoria', 'item'] : ['espec'];
    const L = base.concat(['servico']).concat(C.extras.map((x) => x.id)), ord = C.ordemOque || [], pos = (k) => { const i = ord.indexOf(k); return i < 0 ? 900 + L.indexOf(k) : i; };
    return L.sort((a, b) => pos(a) - pos(b)).map((k) => ({ k, extra: C.extras.find((x) => x.id === k) || null, ativo: k === 'item' || !!C.extras.find((x) => x.id === k) || U[k] !== false }));
  }
  function abaPassos(nm) {
    const U = C.usar, P = C.passos, eix = C.modelo === 'eixos';
    const linha = (num, rot, campo, k, fixo, dica, arrasta, extra) => { const fora = k && U[k] === false && !extra;
      return '<div class="cartao pq362' + (fora ? ' fora' : '') + '" data-pk="' + esc(k || '') + '"' + (arrasta && !fora ? ' draggable="true"' : '') + ' style="padding:6px 8px;margin:4px 0' + (fora ? ';opacity:.45' : '') + '"><div class="linha" style="margin:0">'
        + '<span class="pq-alca" title="' + (arrasta ? 'Arraste para mudar a ordem' : 'A ordem do Onde segue o mapa: unidade › edificação › ambiente › posto') + '" style="cursor:' + (arrasta && !fora ? 'grab' : 'not-allowed') + ';opacity:' + (arrasta ? 1 : 0.35) + ';user-select:none">⠿</span><b style="min-width:22px">' + num + '</b>'
        + (extra ? '<input type="text" data-x="' + C.extras.indexOf(extra) + '" data-k="nome" value="' + esc(extra.nome || '') + '" placeholder="Nome do passo" style="flex:1">' : '<input type="text" data-c="' + (campo === 'instituto' ? 'instituto' : 'passos.' + campo) + '" value="' + esc((campo === 'instituto' ? C.instituto : P[campo]) || '') + '" placeholder="' + esc(rot) + '" style="flex:1"' + (fora ? ' disabled' : '') + '>')
        + (fixo ? '<span class="dica" style="margin:0" title="Passo obrigatório">fixo</span>' : extra ? '<button type="button" class="btn secondary sm" data-a="x-tira" data-i="' + C.extras.indexOf(extra) + '" title="Excluir este passo">🗑</button>' : fora ? '<button type="button" class="btn secondary sm" data-a="p-volta" data-k="' + k + '" title="Voltar com este passo">↺</button>' : '<button type="button" class="btn secondary sm" data-a="p-tira" data-k="' + k + '" title="Excluir este passo">🗑</button>')
        + '</div>' + (dica ? '<div class="dica" style="margin:3px 0 0 30px">' + dica + '</div>' : '')
        + (extra ? '<div style="margin-left:30px"><input type="text" data-x="' + C.extras.indexOf(extra) + '" data-k="dica" value="' + esc(extra.dica || '') + '" placeholder="Pergunta mostrada (opcional)" style="margin-top:4px"><textarea data-x="' + C.extras.indexOf(extra) + '" data-k="opcoes" placeholder="Uma opção por linha" style="margin-top:4px;min-height:54px">' + esc((extra.opcoes || []).join('\n')) + '</textarea></div>' : '') + '</div>'; };
    let n = 0; const N = () => ++n + ' —';
    const onde = linha(N(), 'Unidade', 'instituto', null, true, 'o nome da unidade (vazio = o nome do mapa: ' + esc(nm) + ')')
      + linha(N(), eix ? 'Bloco' : 'Edificação', 'predio', null, true, 'os prédios/blocos do mapa')
      + linha(U.salas === false ? '·' : N(), 'Ambiente', 'sala', 'salas', false, U.salas === false ? 'excluído: da edificação vai direto ao andar inteiro' : 'as salas achadas pelas paredes')
      + linha(U.posto === false ? '·' : N(), eix ? 'Posto (opcional)' : 'Posto de trabalho', 'mesa', 'posto', false, U.posto === false ? 'excluído: do ambiente vai direto ao "O quê"' : 'a mesa ou o equipamento no ambiente' + (U.mesa === false ? '' : '; com mais de um equipamento na mesa, um passo para escolher qual'))
      + (U.posto === false ? '' : '<label class="k" style="margin:0 0 4px 30px"><input type="checkbox" data-c="usar.mesa"' + (U.mesa !== false ? ' checked' : '') + '><span>Escolher o equipamento quando a mesa tem vários (desligado: cada equipamento aparece direto)</span></label>');
    const oque = passosOque().map((p) => { const nomes = { espec: 'Categoria (o problema, por tipo de equipamento)', area: 'Área responsável', categoria: 'Categoria', item: 'Serviço / Ativo', servico: 'Serviço (lido da página do sistema de chamados)' };
      const dicas = { espec: 'as listas da aba 📋 Listas', area: 'TI, Manutenção predial, Limpeza…', categoria: 'Hardware, Rede, Elétrica…', item: 'o que precisa ser feito (catálogo abaixo)', servico: 'para qual serviço do sistema de chamados vai o pedido' };
      return p.extra ? linha(N(), 'Passo a mais', '', p.k, false, 'uma lista de opções; a escolha entra na descrição', true, p.extra) : linha(p.ativo ? N() : '·', nomes[p.k], p.k, p.k === 'item' ? null : p.k, p.k === 'item', p.ativo ? dicas[p.k] : 'excluído', true); }).join('');
    return '<h4>Modelo dos passos</h4><label class="c"><span>Modelo</span><select data-modelo="1"><option value="classico"' + (eix ? '' : ' selected') + '>Clássico: Unidade › Edificação › Ambiente › Posto de trabalho › Categoria / Serviço</option><option value="eixos"' + (eix ? ' selected' : '') + '>Dois eixos: Onde (Unidade › Bloco › Ambiente › Posto) + O quê (Área › Categoria › Serviço/Ativo)</option></select></label>'
      + tx('Título do assistente', 'titulo') + tx('Prefixo das edificações', 'sala.prefixoPredio', 'Prédio') + '<p class="dica">O prefixo entra na frente de nomes curtos ("L" vira "Prédio L"). Vazio = sem prefixo.</p>'
      + '<h4>📍 Onde (árvore de localização)</h4>' + onde
      + '<h4>🧾 O quê ' + (eix ? '(catálogo de serviços)' : '') + ' — arraste ⠿ para reordenar</h4><div data-lista-oque="1">' + oque + '</div>'
      + '<button type="button" class="btn secondary sm" data-a="x-mais" title="Acrescenta um passo com uma lista de opções (a escolha entra na descrição do pedido)">＋ Passo</button>'
      + '<h4>🏁 Fim</h4>' + linha('✓', 'Descrição', 'descricao', 'descricao', false, U.descricao === false ? 'fora da barra: a descrição aparece no último passo' : 'o texto pronto para copiar — aparece na barra de passos acima da prévia, com ou sem o passo do serviço')
      + '<div class="linha"><button type="button" class="btn secondary sm" data-a="p-restaura" title="Volta todos os passos excluídos, os nomes e a ordem de fábrica do modelo (os passos a mais ficam)">↺ Restaurar os passos</button></div>'
      + (eix ? '<h4>Catálogo de serviços (O quê)</h4><p class="dica">Uma linha por serviço/ativo: <b>Área &gt; Categoria &gt; Serviço</b>. Ex.: TI &gt; Hardware &gt; Computador não liga.</p><textarea data-cat="1" style="min-height:180px">' + esc((C.catalogo || []).join('\n')) + '</textarea><div class="linha"><button type="button" class="btn secondary sm" data-a="cat-pad">Voltar ao catálogo de exemplo</button></div>' : '');
  }
  function ligarArrastoPassos(cp) {
    const lista = cp.querySelector('[data-lista-oque]'); if (!lista) return; let pego = null;
    lista.querySelectorAll('.pq362[draggable="true"]').forEach((el) => {
      el.addEventListener('dragstart', (e) => { pego = el.dataset.pk; el.style.opacity = '.5'; try { e.dataTransfer.setData('text/plain', pego); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* ignora */ } });
      el.addEventListener('dragend', () => { el.style.opacity = ''; pego = null; lista.querySelectorAll('.pq362').forEach((x) => { x.style.borderTop = ''; }); });
      el.addEventListener('dragover', (e) => { if (!pego) return; e.preventDefault(); lista.querySelectorAll('.pq362').forEach((x) => { x.style.borderTop = ''; }); el.style.borderTop = '3px solid var(--accent,#6aa9ff)'; });
      el.addEventListener('drop', (e) => { e.preventDefault(); const alvo = el.dataset.pk; if (!pego || pego === alvo) return; moverPasso(pego, alvo); });
    });
  }
  function moverPasso(k, antes) { const ord = passosOque().map((p) => p.k).filter((x) => x !== k); let i = ord.indexOf(antes); if (i < 0) i = ord.length; ord.splice(i, 0, k); C.ordemOque = ord; guardar(); desenhar(); }
  /* [363ª, J] sistema de chamados: escolhe o nome e o conteúdo da pasta técnica */
  function sistemaHTML() {
    const S = sistemaDe(C);
    return '<h4>🎫 Sistema de chamados</h4><label class="c"><span>Gerar a pasta técnica para</span><select data-c="sistema">' + SISTEMAS363.map((x) => '<option value="' + x[0] + '"' + (S[0] === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select></label>'
      + (S[0] === 'outro' ? tx('Nome do sistema', 'sistemaNome', 'ex.: Sistema de Chamados da Reitoria') : '')
      + '<p class="dica">Pasta: <b>extensoes/' + esc(pastaTecnica(C)) + '</b>. ' + esc(S[3]) + (S[0] === 'znuny' ? '' : ' Leva os mapas, o visualizador (página à parte), o inventário em CSV e um LEIA-ME; sai sempre no .zip.') + '</p>';
  }
  /* [363ª, J] "verifique a coerência entre os botões dessa seção. Aparentemente, habilitar ou desabilitar o botão 'Extremo lowpoly' não está
   * surtindo efeito." — as caixas "Navegável / Extremo lowpoly / Completo" só escolhiam QUAIS ARQUIVOS a mais iam para a pasta técnica; a
   * prévia e o assistente usavam outro campo (aba 🏛️ Unidades e mapa › Versão), que ficava em "Navegável". Agora a versão é escolhida aqui
   * (vale para a prévia, para o assistente e sai sempre nos arquivos), com o LOD geral e o botão da janela 📋 LOD por objeto. */
  function qualidadeHTML() {
    const V = [['navegavel', 'Navegável', 'detalhado até 20 m da câmera, leve ao longe (padrão; é o que a prévia mostrava até agora)'], ['extremo', 'Extremo lowpoly', 'só as paredes de fora, lajes e telhado; equipamentos com 1 a 4 caixas (o mais leve)'], ['completo', 'Completo', 'o mapa como ele é: cada objeto inteiro; ao gerar, com todas as peças do 3D (uma planta com todas as superfícies)']];
    const nLod = Object.keys(C.lodTipos || {}).length + Object.keys(C.lodIds || {}).length, det = C.detalhe == null ? 5 : C.detalhe;
    return '<h4>🎨 Qualidade do mapa gerado</h4><p class="dica">A versão escolhida vale para a prévia ao lado, para o assistente e sai sempre nos arquivos.</p>'
      + V.map(([k, t, d]) => '<label class="k"><input type="radio" name="ce363versao" data-c="mapa" value="' + k + '"' + (C.mapa === k ? ' checked' : '') + '><span><b>' + t + '</b><br><span class="dica">' + d + '</span></span></label>').join('')
      + ckQ()
      + '<label class="c" title="O mesmo controle da barra ⚡ Fluidez ⇄ Detalhe 🔍 das extensões (o valor inicial dela): 0 = prédios como caixas, 10 = todos os objetos com todos os detalhes"><span>📉 Nível de detalhe (LOD) geral</span><span class="linha" style="margin:0"><input type="range" min="0" max="10" step="1" data-c="detalhe" value="' + det + '" style="flex:1"><b data-i="det">' + det + '</b></span></label>'
      + '<div class="linha"><button type="button" class="btn secondary sm" data-a="lod-janela" title="Abre uma janela à parte com a lista dos objetos do mapa por tipo: cada tipo (ou cada objeto) segue a versão, vira uma caixa simples ou fica fora do mapa gerado">📋 LOD por objeto…</button><span class="dica">' + (nLod ? nLod + ' regra(s) definida(s)' : 'nenhuma regra: todos seguem a versão') + '</span></div>'
      + '<h4>Versões a mais na pasta técnica</h4><div class="linha">' + ck('Navegável', 'gerar.navegavel') + ck('Extremo lowpoly', 'gerar.extremo') + ck('Completo', 'gerar.completo') + '</div><p class="dica">Além da versão escolhida acima, que sai sempre: o sistema de chamados pode trocar de versão pela barra ⚡ Fluidez ⇄ Detalhe 🔍. O completo monta o mapa inteiro no "Ver em 3D" antes (leva mais tempo).</p>';
  }
  /* [363ª, J] janela à parte 📋 LOD por objeto (para não poluir a janela do construtor) */
  let lodJ = null, lodFiltro = '', lodAbertos = new Set();
  function rotuloTipo(t) { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[t], OT = window.ObjectTypes && ObjectTypes.get ? ObjectTypes.get(t) : null, P = window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[t]; return String((R && R.rotulo) || (OT && (OT.label || OT.nome)) || (P && (P.label || P.nome)) || t).split(' (')[0].slice(0, 60); }
  const SEL_LOD = (v, attr) => '<select ' + attr + '>' + [['', 'Segue a versão'], ['caixa', 'Caixa simples'], ['oculto', 'Oculto (fora do mapa)']].map(([k, t]) => '<option value="' + k + '"' + ((v || '') === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
  function desenharLod() {
    if (!lodJ) return; const m = mapaAberto(), por = {}, f = lodFiltro.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    (m && m.objects || []).forEach((o) => { if (!o || !o.tipo) return; (por[o.tipo] = por[o.tipo] || []).push(o); });
    const tipos = Object.keys(por).map((t) => ({ t, rot: rotuloTipo(t), n: por[t].length })).filter((x) => !f || (x.rot + ' ' + x.t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(f)).sort((a, b) => a.rot.localeCompare(b.rot, 'pt-BR'));
    lodJ.querySelector('.lCorpo').innerHTML = tipos.length ? tipos.map((x) => '<div class="lTipo"><div class="linha" style="margin:2px 0"><button type="button" class="btn secondary sm" data-lab="' + esc(x.t) + '" title="Mostrar os objetos deste tipo">' + (lodAbertos.has(x.t) ? '▾' : '▸') + '</button><span style="flex:1"><b>' + esc(x.rot) + '</b> <span class="dica">' + esc(x.t) + ' · ' + x.n + '</span></span>' + SEL_LOD(C.lodTipos[x.t], 'data-lt="' + esc(x.t) + '"') + '</div>'
      + (lodAbertos.has(x.t) ? '<div style="margin:0 0 6px 30px">' + por[x.t].slice(0, 300).map((o) => '<div class="linha" style="margin:2px 0"><span style="flex:1;font-size:12px">' + esc(o.nome || o.texto3d && o.texto3d.texto || o.id) + ' <span class="dica">' + esc(o.id) + '</span></span>' + SEL_LOD(C.lodIds[o.id], 'data-lo="' + esc(o.id) + '"') + '</div>').join('') + (por[x.t].length > 300 ? '<div class="dica">… e mais ' + (por[x.t].length - 300) + '</div>' : '') + '</div>' : '') + '</div>').join('') : '<p class="dica">Nenhum objeto' + (f ? ' com esse nome' : ' no mapa aberto') + '.</p>';
  }
  function abrirLod() {
    if (lodJ && lodJ.isConnected) { lodJ.remove(); lodJ = null; return; }
    const el = document.createElement('div'); el.className = 'ce349 ce363lod'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="cCab"><b>📋 LOD por objeto</b><span class="cSub">mapa gerado para as extensões</span><span style="flex:1"></span><button type="button" class="icon-btn sm" data-l="fechar" title="Fechar">✕</button></div>'
      + '<div style="padding:8px 12px;border-bottom:1px solid var(--border,#3a4250)"><p class="dica" style="margin:0 0 6px">Cada tipo de objeto (ou cada objeto, em ▸) <b>segue a versão</b> escolhida, vira uma <b>caixa simples</b> (no Completo, em vez de todas as peças; no Navegável e no Extremo o objeto já é uma caixa) ou fica <b>oculto</b> (não entra no mapa gerado). O que vale para o objeto ganha do que vale para o tipo.</p><div class="linha" style="margin:0"><input type="text" data-l="filtro" placeholder="🔎 filtrar por nome ou tipo" value="' + esc(lodFiltro) + '" style="flex:1"><button type="button" class="btn secondary sm" data-l="zera" title="Apaga todas as regras: todos os objetos seguem a versão">Todos seguem a versão</button></div></div>'
      + '<div class="lCorpo" style="flex:1;overflow:auto;padding:8px 12px"></div>';
    document.body.appendChild(el); lodJ = el;
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cCab'), {}); } catch (e) { /* ignora */ }
    const mudouLod = () => { guardar(); mapaPrevia = null; previa(true); if (J && aba === 'gerar') desenhar(); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-l],[data-lab]'); if (!b) return;
      if (b.dataset.lab) { const t = b.dataset.lab; if (lodAbertos.has(t)) lodAbertos.delete(t); else lodAbertos.add(t); desenharLod(); return; }
      if (b.dataset.l === 'fechar') { el.remove(); lodJ = null; }
      else if (b.dataset.l === 'zera') { if (!window.confirm('Apagar todas as regras de LOD por objeto?')) return; C.lodTipos = {}; C.lodIds = {}; mudouLod(); desenharLod(); }
    });
    el.addEventListener('input', (e) => { if (e.target.dataset.l === 'filtro') { lodFiltro = e.target.value; desenharLod(); } });
    el.addEventListener('change', (e) => {
      const i = e.target; if (i.dataset.lt != null) { if (i.value) C.lodTipos[i.dataset.lt] = i.value; else delete C.lodTipos[i.dataset.lt]; mudouLod(); }
      else if (i.dataset.lo != null) { if (i.value) C.lodIds[i.dataset.lo] = i.value; else delete C.lodIds[i.dataset.lo]; mudouLod(); }
    });
    desenharLod();
  }
  function corpo() {
    const m = mapaAberto(), nm = (m && m.nome) || '—';
    if (aba === 'arvore') return window.ArvoreEscolhas365 ? ArvoreEscolhas365.html(C) : '<p class="dica">Editor da árvore indisponível.</p>';   /* [365ª, lote 9] editor visual da árvore de escolhas (js/construtor-arvore-365.js) */
    if (aba === 'gerar') return '<div class="cartao" style="background:rgba(106,169,255,.08)"><b>Como usar</b><ol style="margin:4px 0 0 18px;padding:0;font-size:12.5px;line-height:1.5"><li>Em <b>🧭 Passos</b>, escolha o modelo (clássico ou dois eixos), troque os nomes e exclua o que não usar.</li><li>Confira a prévia ao lado (ela muda na hora).</li><li>Clique em <b>⚡ Gerar tudo</b>.</li></ol></div><h4>Um botão gera tudo</h4><p class="dica">Do mapa aberto (<b>' + esc(nm) + '</b>) saem os mapas das extensões e a configuração do assistente. ' + (temServidor() ? 'O app está aberto por um servidor: os arquivos são gravados direto nas pastas das extensões.' : 'O app está aberto por file:///: sai um .zip com as pastas, para descompactar dentro da pasta do app.') + '</p>'
      + '<div class="linha"><button type="button" class="btn" data-a="padrao" style="font-size:14px;padding:8px 14px">⚡ Gerar tudo (padrão)</button><button type="button" class="btn secondary" data-a="gerar">Gerar com as configurações desta janela</button></div>'
      + '<h4>O que gerar</h4>' + ck('🗺️ Extensão "Mapa e inventário de rede para o sistema de chamados"', 'gerar.znuny', 'para o sistema de chamados (Znuny, CAU, GLPI…): mapas/if-navegavel.js, if-extremo.js e if-completo.js (pasta extensoes/extensao-znuny)') + ck('🧭 Extensão "Requisitar serviços pelo mapa"', 'gerar.requisitar', 'o mapa e o config-assistente.js (nomes, passos, listas e botões)')
      + sistemaHTML()
      + qualidadeHTML()
      + '<h4>Conteúdo</h4>' + ck('Incluir os dispositivos cadastrados (🖧 Dispositivos)', 'gerar.inventario', 'além dos equipamentos postos no mapa (PCs, impressoras, racks…), os cadastrados no inventário do mapa') + ck('Ocultar as salas dos prédios', 'gerar.ocultarSalas', 'o mapa sai sem as paredes de dentro e sem a lista de salas (padrão: desligado)')
      + '<pre class="log" data-i="log" style="display:none"></pre>';
    /* [350ª] "no '1 - conjunto', deve ser o que atualmente está no campo 'Nome do instituto'" · "O campo 'Passo acima (outros institutos)' parece
     * estar sem função" (só vale com 2 ou mais institutos: foi para a aba Institutos) · "Ao clicar no botão '+ Passo', em vez de aparecer o
     * número na sequência, por exemplo '7 - novo passo' [...] acabam ficando entre o 5 e o 6, em vez de ficar no final" — os passos a mais são
     * numerados (7, 8…) e vêm depois do 6 no assistente. */
    if (aba === 'nomes') return abaPassos(nm);
    if (aba === 'salas') return listaSalas() + painelObjSalas() + '<h4>O que conta como sala</h4><p class="dica">As salas são achadas pelas paredes de cada andar (cômodos fechados). Os nomes vêm do cômodo nomeado no app ou de um texto 3D curto dentro dele.</p>'
      + tx('Área mínima (m²)', 'sala.areaMin', '0 = sem mínimo', 'number') + tx('Área máxima (m²)', 'sala.areaMax', '0 = sem máximo', 'number') + ck('Só as salas com nome', 'sala.soComNome', 'as que ficariam "Sala 1", "Sala 2"… não aparecem') + ck('Sem salas no andar: oferecer o andar inteiro', 'sala.andarInteiro')
      + '<h4>Mesas</h4><label class="c"><span>Agrupar os equipamentos</span><select data-c="sala.agrupar">' + [['distancia', 'Pela distância (campo abaixo)'], ['mesas', 'Pelas mesas do mapa (cada mesa é uma)']].map(([v, t]) => '<option value="' + v + '"' + ((C.sala.agrupar || 'distancia') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + tx('Juntar numa mesa (m)', 'sala.distPosto', '0,8', 'number') + '<p class="dica">Pela distância: equipamentos a menos dessa distância uns dos outros ficam na mesma mesa; <b>0 = não juntar</b> (cada equipamento é uma). Pelas mesas: os equipamentos em cima (ou a até 35 cm) da mesma mesa ficam juntos, e mesas encostadas (0 m) continuam separadas; o que não está em mesa nenhuma segue a distância.</p>'
      + '<h4>Geração do mapa</h4>' + ck('Ocultar as salas dos prédios', 'gerar.ocultarSalas', 'o mapa sai sem as paredes de dentro e sem a lista de salas (padrão: desligado)');
    /* [350ª] "aparece ' | manuten equip'. Acaba ficando confuso, isso é mesmo necessário? Poderia ser apenas o texto e uma quebra de linha." ·
     * "Deve ser possível adicionar mais Especificações, não apenas estas." — só o texto, uma linha por problema; as palavras que ajudam a achar o
     * serviço da página são deduzidas do próprio texto (rede, impressão, senha, programa, apresentação…). Listas novas com nome próprio e os
     * tipos de equipamento que usam cada uma. */
    if (aba === 'espec') { const T = (window.InventarioRede342 && InventarioRede342.TIPOS) || [], R = (window.InventarioRede342 && InventarioRede342.ROTULO) || {};
      const nomeL = (k) => (C.nomesEspec[k] || (GRUPOS.find((g) => g[0] === k) || [0, k])[1]);
      const chaves = GRUPOS.map((g) => g[0]).concat(Object.keys(C.especificacao).filter((k) => !GRUPOS.some((g) => g[0] === k)));
      return (C.modelo === 'eixos' ? '<div class="cartao" style="background:rgba(250,204,21,.08)">No modelo <b>dois eixos</b>, o "O quê" vem do <b>catálogo de serviços</b> (Área › Categoria › Serviço). Edite-o aqui em <b>🌳 Árvore</b>, arrastando, renomeando e acrescentando ramos. As listas abaixo valem no modelo clássico.<div class="linha"><button type="button" class="btn sm" data-aba="arvore">🌳 Editar a árvore do "O quê"</button></div></div>' : '<div class="linha"><button type="button" class="btn secondary sm" data-aba="arvore" title="As mesmas listas, como árvore: arrastar entre listas, renomear, acrescentar">🌳 Ver e editar como árvore</button></div>') + '<h4>Lista da especificação</h4><p class="dica">Uma linha por problema (o que a pessoa escolhe no passo "' + esc(C.passos.espec) + '"). Cada tipo de equipamento usa uma lista.</p>'
      + chaves.map((k) => { const prop = !GRUPOS.some((g) => g[0] === k), tipos = T.filter((t) => C.grupoTipo[t] === k);
        return '<div class="cartao">' + (prop ? '<div class="linha"><input type="text" data-en="' + esc(k) + '" value="' + esc(nomeL(k)) + '" style="flex:1;font-weight:700" title="Nome da lista"><button type="button" class="btn secondary sm" data-a="esp-tira" data-e="' + esc(k) + '" title="Excluir a lista">🗑</button></div>' : '<b>' + nomeL(k) + '</b>')
          + '<textarea data-e="' + esc(k) + '" style="margin-top:4px">' + esc((C.especificacao[k] || []).map((x) => x[0]).join('\n')) + '</textarea>'
          + (prop ? '<div class="dica" style="margin-top:4px">Vale para:</div><div style="display:flex;flex-wrap:wrap;gap:2px 10px">' + T.map((t) => '<label style="display:flex;gap:4px;align-items:center;font-size:12.5px"><input type="checkbox" data-gt="' + esc(t) + '" data-e="' + esc(k) + '"' + (C.grupoTipo[t] === k ? ' checked' : '') + '> ' + esc(R[t] || t) + '</label>').join('') + '</div>' + (tipos.length ? '' : '<div class="dica">(nenhum tipo marcado: a lista não aparece)</div>') : '') + '</div>'; }).join('')
      + '<div class="linha"><button type="button" class="btn secondary sm" data-a="esp-mais">＋ Especificação (lista nova)</button><button type="button" class="btn secondary sm" data-a="espec-pad">Voltar às listas de fábrica</button></div>'; }
    if (aba === 'inst') return '<h4>Mapa usado pelo assistente</h4><label class="c"><span>Versão</span><select data-c="mapa">' + [['navegavel', 'Navegável (padrão)'], ['extremo', 'Extremo lowpoly'], ['completo', 'Completo (todos os objetos)']].map(([v, t]) => '<option value="' + v + '"' + (C.mapa === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label class="c"><span>Barra de detalhe (0–10)</span><input type="number" data-c="detalhe" min="0" max="10" step="1" value="' + (C.detalhe == null ? '' : C.detalhe) + '" placeholder="vazio = 5"></label><p class="dica">0 = mais fluido (prédios como caixas); 10 = todos os objetos com todos os detalhes. Na extensão a barra fica em ⚙.</p>'
      + '<h4>Unidades (um passo antes)</h4><p class="dica">Com duas ou mais, o assistente começa por um passo de escolha da unidade; cada uma usa um mapa guardado no app (aparece na prévia). Com uma só, vale o mapa dela; com a lista vazia, o mapa aberto.</p>' + tx('Nome desse passo', 'passos.campus', 'Instituição')
      + C.institutos.map((x, i) => '<div class="cartao"><div class="linha"><input type="text" data-n="' + i + '" data-k="nome" value="' + esc(x.nome || '') + '" placeholder="Nome da unidade" style="flex:1"><button type="button" class="btn secondary sm" data-a="n-tira" data-i="' + i + '">🗑</button></div><label class="c"><span>Mapa do app</span><select data-n="' + i + '" data-k="mapaApp"><option value="">— escolha —</option>' + mapasApp.map((mm) => '<option value="' + esc(mm.id) + '"' + (x.mapaApp === mm.id ? ' selected' : '') + '>' + esc(mm.nome || mm.id) + '</option>').join('') + '</select></label><label class="c"><span>Endereço (opcional)</span><input type="text" data-n="' + i + '" data-k="endereco" value="' + esc(x.endereco || '') + '"></label><div class="linha"><label>Latitude <input type="number" step="any" data-n="' + i + '" data-k="lat" value="' + esc(x.lat == null ? '' : x.lat) + '"></label><label>Longitude <input type="number" step="any" data-n="' + i + '" data-k="lng" value="' + esc(x.lng == null ? '' : x.lng) + '"></label></div></div>').join('')
      + '<button type="button" class="btn secondary sm" data-a="n-mais">＋ Unidade</button>'
      + '<h4>Google Maps (opcional)</h4>' + ck('Mostrar o atalho "📍 Google Maps" em cada unidade', 'googleMaps.ativo', 'padrão: desligado — o assistente funciona só com os mapas locais, sem internet') + ck('Embutir o mapa do Google na tela das unidades', 'googleMaps.embutir', 'precisa de internet; usa o endereço ou a latitude/longitude da 1ª unidade');
    return '<h4>Botões que aparecem</h4>' + ck('Andares (Térreo, 2º piso…)', 'botoes.andares') + ck('← Voltar', 'botoes.voltar') + ck('Recomeçar', 'botoes.recomecar') + ck('⚙ Mapa e inventário', 'botoes.dados') + ck('Campo "Abrir chamado para outro usuário"', 'botoes.outraPessoa') + ck('Copiar descrição', 'botoes.copiar') + ck('Abrir o serviço escolhido', 'botoes.abrirServico') + ck('＋ e − de zoom no mapa (e ⟲ voltar ao enquadramento)', 'botoes.zoom', 'a roda do mouse, a pinça de dois dedos e o arraste da câmera funcionam sempre; os botões ajudam no celular e em quem não usa a roda')
      + '<h4>Modo de funcionamento</h4>' + ck('Transições de câmera entre as telas', 'transicoes', 'desligado: cada tela aparece já no lugar, sem animação');
  }
  /* [350ª] "Deve ser possível ocultar salas específicas. Não somente todas ou nenhuma." — as salas achadas no mapa aberto, por prédio e
   * andar, com uma caixa "ocultar" cada (guardado em salasOcultas: "prédio|andar|sala") */
  let salasCache = null;
  function listaSalas() {
    const m = mapaAberto(); if (!m || !MS()) return '';
    const ch = m.id + '|' + (m.atualizadoEm || '') + '|' + (window.ExtNomes354 ? ExtNomes354.assinatura(m.id) : ''); if (!salasCache || salasCache.ch !== ch) { let L = []; try { L = MS().gerar(m, { modo: 'extremo', semNomes354: true }).salas || []; }   /* [354ª] chaves de ocultar/só desenho com os nomes automáticos */ catch (e) { L = []; } salasCache = { ch, L }; }
    const L = salasCache.L; if (!L.length) return '<h4>Salas do mapa</h4><p class="dica">Nenhuma sala fechada achada no mapa aberto.</p>';
    const grupos = {}; L.forEach((q) => { const k = q.predio + ' — ' + q.andar; (grupos[k] = grupos[k] || []).push(q); });
    const oc = C.salasOcultas || [], sb = C.semBotao || [];
    /* [351ª] "apesar de ter um prédio inteiro e, também, com salas, deve ser possível não gerar os botões para clicar neles, ou seja, ficarão
       ali somente como o desenho para referência" — "só desenho": aparece no mapa da extensão, mas sem botão (nem na lista nem clicando) */
    const predios = [...new Set(L.map((q) => q.predio))];
    return '<h4>Prédios — só desenho (sem botão para clicar)</h4><div style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-bottom:6px">' + predios.map((pn) => '<label style="display:flex;gap:5px;align-items:center;font-size:12.5px" title="O prédio continua desenhado no mapa da extensão, só como referência: não vira botão nem item da lista (nem as salas dele)"><input type="checkbox" data-sb="' + esc('P|' + pn) + '"' + (sb.indexOf('P|' + pn) >= 0 ? ' checked' : '') + '> 🏢 ' + esc(pn) + '</label>').join('') + '</div>'
      + '<h4>Salas do mapa (' + L.length + ') — “ocultar” tira do mapa; “só desenho” deixa desenhada, sem botão</h4><div style="max-height:240px;overflow:auto;border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 8px">'
      + Object.keys(grupos).map((g) => '<div style="margin:4px 0"><b style="font-size:12px;opacity:.8">' + esc(g) + '</b><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:1px 8px">' + grupos[g].map((q) => { const k = q.predio + '|' + q.andar + '|' + q.nome; return '<div style="display:flex;gap:8px;align-items:center;font-size:12.5px" title="' + esc(q.area) + ' m²"><b style="flex:1;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(q.nome) + '</b><label title="Some do mapa da extensão"><input type="checkbox" data-so="' + esc(k) + '"' + (oc.indexOf(k) >= 0 ? ' checked' : '') + '> ocultar</label><label title="Fica desenhada no mapa, mas não vira botão"><input type="checkbox" data-sb="' + esc(k) + '"' + (sb.indexOf(k) >= 0 ? ' checked' : '') + '> só desenho</label></div>'; }).join('') + '</div></div>').join('')
      + '</div><div class="linha"><button type="button" class="btn secondary sm" data-a="so-nenhuma">Mostrar todas</button></div>';
  }
  /* ── [358ª] OBJETOS NAS SALAS: o que aparece no mapa gerado, por sala (como a janela Camadas: grupos com 👁️ e "só este", e cada objeto) ──
   * Pedido: "As salas são definidas não só como uma representação 2D, mas 3D também. Deve ser possível ocultar objetos nas salas de um jeito
   * mais criterioso. Deve haver ferramentas para isso nessa janela. Por exemplo, em uma sala, pode se ter computadores, mesas e um rack. Deve
   * ser possível deixar visível só o rack. Se for útil, a sistemática da janela 'Camadas' pode ser usada e outros controles por objeto."
   * Regras em C.objSalas: '*' (todas as salas) e cada sala ('prédio|andar|sala'); em cada uma g = grupos ocultos ({ 'd:pc': 0, 'm:cadeira': 0 })
   * e o = objetos com escolha própria (0 oculto, 1 visível, vale mais que o grupo). A sala vale mais que o '*'. */
  let selSala = '*'; const abertosG = new Set();
  const altPisoDe = (m) => +m.alturaPiso || 2.8;
  function grupoDoObj(o) {
    const M = MS(); if (!M) return null; const td = M._tipoDeDispositivo ? M._tipoDeDispositivo(o) : null;
    if (td) { const R = (window.InventarioRede342 && InventarioRede342.ROTULO) || {}; return { k: 'd:' + td, rot: '🖥️ ' + (R[td] || td), disp: true }; }
    const cl = M._classeDoObjeto ? M._classeDoObjeto(o, false) : 'movel'; if (cl !== 'movel') return null;
    const R = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo], OT = window.ObjectTypes && ObjectTypes.get ? ObjectTypes.get(o.tipo) : null, rot = (R && R.rotulo) || (OT && (OT.label || OT.nome)) || o.tipo;
    return { k: 'm:' + o.tipo, rot: '🪑 ' + String(rot).split(' (')[0].split(' — ')[0].slice(0, 48), disp: false };
  }
  /** objetos (móveis e equipamentos) dentro de cada sala do mapa (mesmo teste da extensão: retângulo da sala e altura do andar) */
  let objSalasCache = null;
  function objetosPorSala(m) {
    const L = (salasCache && salasCache.L) || []; const ch = (salasCache && salasCache.ch) + '|' + (m.objects || []).length; if (objSalasCache && objSalasCache.ch === ch) return objSalasCache.r;
    const H = altPisoDe(m), r = {};
    L.forEach((q) => { r[q.predio + '|' + q.andar + '|' + q.nome] = []; });
    (m.objects || []).forEach((o) => {
      const g = grupoDoObj(o); if (!g) return; const x = +o.x, z = +o.y, y = (+o.elevacao || 0) + (+o.piso || 0) * H;
      const cand = L.filter((q) => q.lim && x >= q.lim[0] - 0.05 && x <= q.lim[2] + 0.05 && z >= q.lim[1] - 0.05 && z <= q.lim[3] + 0.05 && y >= q.y - 0.3 && y < q.y + 3.2).sort((a, b) => a.area - b.area)[0];
      if (cand) r[cand.predio + '|' + cand.andar + '|' + cand.nome].push({ o, g });
    });
    objSalasCache = { ch, r }; return r;
  }
  function visivelNaSala(c, salaK, o, gk) {
    const R = c.objSalas || {}, rs = R[salaK] || {}, rg = R['*'] || {};
    if (rs.o && rs.o[o.id] != null) return !!rs.o[o.id];
    if (rs.g && rs.g[gk] != null) return !!rs.g[gk];
    if (rg.g && rg.g[gk] != null) return !!rg.g[gk];
    return true;
  }
  /** ids dos objetos que não entram no mapa gerado (as regras de cada sala) */
  function ocultosDe(m, c) {
    c = c || C; if (!m || !c) return [];
    const out = (m.objects || []).filter((o) => lodDe(o, c) === 'oculto').map((o) => o.id);   /* [363ª, J] 📋 LOD por objeto: "Oculto" */
    if (!c.objSalas || !Object.keys(c.objSalas).length) return out.sort();
    if (!salasCache) { try { listaSalas(); } catch (e) { return out.sort(); } }
    const por = objetosPorSala(m);
    Object.keys(por).forEach((k) => por[k].forEach(({ o, g }) => { if (!visivelNaSala(c, k, o, g.k)) out.push(o.id); }));
    return out.sort();
  }
  function painelObjSalas() {
    const m = mapaAberto(); if (!m || !salasCache || !salasCache.L.length) return '';
    const por = objetosPorSala(m), chaves = Object.keys(por).filter((k) => por[k].length); if (selSala !== '*' && !por[selSala]) selSala = '*';
    const lista = selSala === '*' ? chaves.flatMap((k) => por[k].map((x) => Object.assign({ sala: k }, x))) : por[selSala].map((x) => Object.assign({ sala: selSala }, x));
    const grupos = {}; lista.forEach((x) => { const G = grupos[x.g.k] = grupos[x.g.k] || { rot: x.g.rot, disp: x.g.disp, itens: [] }; G.itens.push(x); });
    const ks = Object.keys(grupos).sort((a, b) => (grupos[b].disp - grupos[a].disp) || grupos[a].rot.localeCompare(grupos[b].rot));
    const R = C.objSalas[selSala] || {}, ocultos = ocultosDe(m, C).length;
    const opSala = '<option value="*"' + (selSala === '*' ? ' selected' : '') + '>Todas as salas (regra geral)</option>' + chaves.map((k) => '<option value="' + esc(k) + '"' + (k === selSala ? ' selected' : '') + '>' + esc(k.split('|').join(' › ')) + ' (' + por[k].length + ')' + (C.objSalas[k] ? ' •' : '') + '</option>').join('');
    const linhaG = (gk) => { const G = grupos[gk], vis = selSala === '*' ? !(R.g && R.g[gk] === 0) : G.itens.some((x) => visivelNaSala(C, x.sala, x.o, gk)), todos = selSala !== '*' && G.itens.every((x) => visivelNaSala(C, x.sala, x.o, gk)), ab = abertosG.has(gk) && selSala !== '*';
      return '<div class="og358" style="border-bottom:1px solid var(--border,#3a4250);padding:3px 0"><div style="display:flex;gap:6px;align-items:center"><label style="display:flex;gap:6px;align-items:center;flex:1;cursor:pointer" title="Mostrar/ocultar o grupo inteiro"><input type="checkbox" data-og="' + esc(gk) + '"' + (vis ? ' checked' : '') + (vis && !todos && selSala !== '*' ? ' data-meio="1"' : '') + '><span>' + esc(G.rot) + ' <span class="dica" style="display:inline">(' + G.itens.length + ')</span></span></label>'
        + '<button type="button" class="btn secondary sm" data-a="og-so" data-g="' + esc(gk) + '" title="Só este grupo visível (os outros ficam ocultos), como o &quot;solo&quot; das Camadas">só este</button>'
        + (selSala !== '*' ? '<button type="button" class="btn secondary sm" data-a="og-abre" data-g="' + esc(gk) + '" title="Mostrar cada objeto do grupo">' + (ab ? '▾' : '▸') + '</button>' : '') + '</div>'
        + (ab ? '<div style="padding:2px 0 4px 26px;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1px 8px">' + G.itens.map((x) => { const own = R.o && R.o[x.o.id] != null; return '<label style="display:flex;gap:5px;align-items:center;font-size:12.5px" title="' + esc(x.o.id) + (own ? ' — escolha própria (vale mais que o grupo)' : '') + '"><input type="checkbox" data-oo="' + esc(x.o.id) + '" data-g="' + esc(gk) + '"' + (visivelNaSala(C, x.sala, x.o, gk) ? ' checked' : '') + '><span>' + esc(x.o.nome || x.o.tipo) + (own ? ' <b title="escolha própria">•</b>' : '') + '</span></label>'; }).join('') + '</div>' : '') + '</div>'; };
    return '<h4>👁️ Objetos nas salas (o que aparece no mapa gerado)</h4><p class="dica">Como as Camadas: cada grupo (tipo de equipamento ou de móvel) tem 👁️ e "só este"; dentro da sala, ▸ mostra cada objeto (a escolha de um objeto vale mais que a do grupo, e a da sala vale mais que a geral). Ex.: numa sala com PCs, mesas e um rack, "só este" no Rack deixa só o rack.</p>'
      + '<label class="c"><span>Sala</span><select data-osala="1">' + opSala + '</select></label>'
      + (ks.length ? '<div style="max-height:300px;overflow:auto;border:1px solid var(--border,#3a4250);border-radius:6px;padding:2px 8px" data-scroll358="og">' + ks.map(linhaG).join('') + '</div>' : '<p class="dica">Nenhum móvel ou equipamento nesta sala.</p>')
      + '<div class="linha"><button type="button" class="btn secondary sm" data-a="og-tudo">Mostrar tudo ' + (selSala === '*' ? '(todas as salas)' : 'nesta sala') + '</button><button type="button" class="btn secondary sm" data-a="og-nada">Ocultar tudo ' + (selSala === '*' ? '(todas as salas)' : 'nesta sala') + '</button>' + (Object.keys(C.objSalas).length ? '<button type="button" class="btn secondary sm" data-a="og-zera" title="Apaga as regras de todas as salas">Apagar todas as regras</button>' : '') + '<span class="dica" style="margin:0">' + ocultos + ' objeto(s) oculto(s) no mapa gerado</span></div>';
  }
  function regraOg(acao, gk, id, valor) {
    const m = mapaAberto(), por = m ? objetosPorSala(m) : {}, R = C.objSalas[selSala] = C.objSalas[selSala] || {}; R.g = R.g || {}; R.o = R.o || {};
    const gruposAqui = new Set((selSala === '*' ? Object.values(por).flat() : (por[selSala] || [])).map((x) => x.g.k));
    if (acao === 'grupo') { if (valor) delete R.g[gk]; else R.g[gk] = 0; (selSala === '*' ? [] : (por[selSala] || [])).forEach((x) => { if (x.g.k === gk) delete R.o[x.o.id]; }); }
    else if (acao === 'obj') { R.o[id] = valor ? 1 : 0; }
    else if (acao === 'so') { gruposAqui.forEach((k) => { if (k === gk) delete R.g[k]; else R.g[k] = 0; }); R.o = {}; }
    else if (acao === 'tudo') { R.g = {}; R.o = {}; }
    else if (acao === 'nada') { gruposAqui.forEach((k) => { R.g[k] = 0; }); R.o = {}; }
    if (!Object.keys(R.g).length && !Object.keys(R.o).length) delete C.objSalas[selSala];
    guardar(); desenhar();
  }
  /* [358ª] "ao clicar em um botão da janela, por exemplo, o botão 'Mostrar todas' na aba Salas, acaba dando um salto no scroll [...] deve
   * permanecer no mesmo nível de scroll da janela." — a aba é refeita (innerHTML); a posição do scroll do corpo e das listas roláveis de dentro
   * é guardada antes e devolvida depois (mesma aba) */
  function desenhar() {
    if (!J) return; J.el.querySelectorAll('.cAbas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === aba));
    const cp = J.el.querySelector('.cCorpo'), mesma = cp.dataset.aba358 === aba, top = cp.scrollTop, internos = mesma ? [...cp.querySelectorAll('*')].filter((e) => e.scrollTop > 0).map((e) => [caminhoEl(cp, e), e.scrollTop]) : [];
    const nomes = mesma ? cp.querySelector(':scope > .nomes354') : null;   /* a seção ✏️ Nomes (js/extensoes-nomes-354.js) entra por cima até 0,6 s depois: é guardada e volta na hora, sem empurrar a aba */
    cp.innerHTML = corpo(); cp.dataset.aba358 = aba;
    if (nomes && aba === 'salas') cp.insertBefore(nomes, cp.firstChild);   /* (não data-aba: o clique acha as abas por [data-aba]) */
    if (mesma) { internos.forEach(([c, t]) => { const e = acharEl(cp, c); if (e) e.scrollTop = t; }); cp.scrollTop = top; }
    cp.querySelectorAll('input[data-meio]').forEach((i) => { i.indeterminate = true; });
    if (aba === 'nomes') ligarArrastoPassos(cp);
    if (window.ArvoreEscolhas365) { if (aba === 'arvore') ArvoreEscolhas365.ligar(cp); if (aba === 'botoes') ArvoreEscolhas365.ligarLinks(cp); if (aba === 'espec') ArvoreEscolhas365.ligarListas(cp); }   /* [365ª, lote 9] */
  }
  const caminhoEl = (raiz, e) => { const c = []; while (e && e !== raiz) { c.unshift([...e.parentNode.children].indexOf(e)); e = e.parentNode; } return c; };
  const acharEl = (raiz, c) => { let e = raiz; for (const i of c) { e = e && e.children[i]; } return e || null; };
  function por(caminho, valor) { const p = caminho.split('.'); let o = C; for (let i = 0; i < p.length - 1; i++) o = o[p[i]] = o[p[i]] || {}; o[p[p.length - 1]] = valor; }
  async function rodar(c, botao) {
    const msg = J.el.querySelector('.cRod .msg'), log = J.el.querySelector('[data-i="log"]'); J.el.querySelectorAll('[data-a="padrao"],[data-a="gerar"]').forEach((b) => { b.disabled = true; });
    try {
      const r = await gerar(c, (t) => { msg.textContent = '⏳ ' + t; });
      msg.textContent = r.modo === 'servidor' ? '💾 Gravado nas pastas das extensões (' + r.arquivos.length + ' arquivo(s)). Recarregue a extensão no navegador.' : '⬇️ Baixado ' + r.nome + ' — descompacte dentro da pasta do app e recarregue a extensão.';
      if (log) { log.style.display = ''; log.textContent = r.arquivos.join('\n') + '\n\n' + r.resumo.join('\n'); }
      toast('🧩 Extensões geradas (' + r.arquivos.length + ' arquivo(s)).', 'success', 5000);
    } catch (e) { msg.textContent = '⚠ Não deu para gerar: ' + e.message; toast('Não deu para gerar: ' + e.message, 'error', 6000); }
    J.el.querySelectorAll('[data-a="padrao"],[data-a="gerar"]').forEach((b) => { b.disabled = false; });
  }
  function abrir() {
    if (J && J.el.isConnected) { J.el.remove(); J = null; return; }
    if (!mapaAberto()) { toast('Abra um mapa antes.', 'warn'); return; }
    estilo(); C = config(); previaPronta = false; mapaPrevia = null;
    const el = document.createElement('div'); el.className = 'ce349'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="cCab"><b>🧩 Construtor de extensões</b><span class="cSub">mapas e assistente para o sistema de chamados, a partir do mapa aberto</span><span style="flex:1"></span><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div>'
      + '<div class="cMeio"><div class="cEsq"><div class="cAbas">' + [['gerar', '⚡ Gerar'], ['nomes', '🧭 Passos'], ['salas', '🚪 Ambientes'], ['espec', '📋 Listas'], ['arvore', '🌳 Árvore'], ['inst', '🏛️ Unidades e mapa'], ['botoes', '🔘 Botões e modo']].map(([k, t]) => '<button type="button" data-aba="' + k + '">' + t + '</button>').join('') + '</div><div class="cCorpo"></div></div>'
      + '<div class="cDir"><div class="cDirCab">👁️ Prévia do assistente "Requisitar serviços" com o mapa aberto — muda na hora; os serviços mostrados aqui são de exemplo (na página de verdade vêm dela).</div><iframe class="ce349-previa" title="Prévia do assistente" src="extensoes/extensao-requisitar-servicos/assistente.html?previa=1"></iframe></div></div>'
      + '<div class="cRod"><span class="msg">As mudanças ficam guardadas no app; "Gerar" leva tudo para as extensões.</span><button type="button" class="btn secondary sm" data-a="fabrica">Configuração de fábrica</button></div>';
    document.body.appendChild(el); J = { el };
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cCab'), {}); } catch (e) { /* ignora */ }
    el.addEventListener('click', (e) => {
      const ab = e.target.closest('[data-aba]'); if (ab) { aba = ab.dataset.aba; desenhar(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.i;
      if (a === 'fechar') { el.remove(); J = null; }
      else if (a === 'padrao') { const p = padrao(); p.instituto = ''; p.sistema = C.sistema; p.sistemaNome = C.sistemaNome; /* [363ª, J] o sistema de chamados escolhido vale também no botão padrão */ rodar(p, b); }
      else if (a === 'gerar') rodar(JSON.parse(JSON.stringify(C)), b);
      else if (a === 'lod-janela') abrirLod();
      else if (a === 'fabrica') { if (!window.confirm('Voltar a configuração do construtor à de fábrica?')) return; C = padrao(); guardar(); desenhar(); }
      else if (a === 'x-mais') { const id = 'e' + Date.now().toString(36); C.extras.push(C.extras.length ? { id, nome: 'Novo passo', dica: '', opcoes: ['Opção 1', 'Opção 2'] } : { id, nome: 'Urgência', dica: 'Qual a urgência?', opcoes: ['Baixa', 'Média', 'Alta'] }); guardar(); desenhar(); }
      else if (a === 'p-tira') { C.usar[b.dataset.k] = false; guardar(); desenhar(); }
      else if (a === 'p-volta') { C.usar[b.dataset.k] = true; guardar(); desenhar(); }
      else if (a === 'p-restaura') { C.usar = Object.assign({}, USAR_PAD); C.passos = Object.assign({}, C.passos, NOMES_MODELO[C.modelo] || {}, { descricao: 'Descrição' }); C.ordemOque = []; guardar(); desenhar(); }
      else if (a === 'cat-pad') { C.catalogo = CATALOGO_PAD.slice(); guardar(); desenhar(); }
      else if (a === 'x-tira') { C.extras.splice(i, 1); guardar(); desenhar(); }
      else if (a === 'x-sobe' && i > 0) { C.extras.splice(i - 1, 0, C.extras.splice(i, 1)[0]); guardar(); desenhar(); }
      else if (a === 'x-desce' && i < C.extras.length - 1) { C.extras.splice(i + 1, 0, C.extras.splice(i, 1)[0]); guardar(); desenhar(); }
      else if (a === 'n-mais') { const m = mapaAberto(); C.institutos.push({ nome: C.institutos.length ? 'Outra unidade' : (C.instituto || (m && m.nome) || 'Unidade'), mapaApp: C.institutos.length ? '' : (m && m.id) || '', endereco: '', lat: '', lng: '' }); guardar(); desenhar(); }
      else if (a === 'n-tira') { C.institutos.splice(i, 1); guardar(); desenhar(); }
      else if (a === 'so-nenhuma') { C.salasOcultas = []; C.semBotao = []; guardar(); desenhar(); }
      else if (a === 'og-so') regraOg('so', b.dataset.g);
      else if (a === 'og-abre') { const g = b.dataset.g; if (abertosG.has(g)) abertosG.delete(g); else abertosG.add(g); desenhar(); }
      else if (a === 'og-tudo') regraOg('tudo');
      else if (a === 'og-nada') regraOg('nada');
      else if (a === 'og-zera') { if (!window.confirm('Apagar as regras de objetos de todas as salas?')) return; C.objSalas = {}; guardar(); desenhar(); }
      else if (a === 'esp-mais') { const id = 'lista' + Date.now().toString(36); C.especificacao[id] = [['Não funciona', ''], ['Outro', '']]; C.nomesEspec[id] = 'Nova especificação'; guardar(); desenhar(); }
      else if (a === 'esp-tira') { const id = b.dataset.e; delete C.especificacao[id]; delete C.nomesEspec[id]; Object.keys(C.grupoTipo).forEach((t) => { if (C.grupoTipo[t] === id) delete C.grupoTipo[t]; }); guardar(); desenhar(); }
      else if (a === 'espec-pad') { C.especificacao = JSON.parse(JSON.stringify(ESPEC_PAD)); guardar(); desenhar(); }
    });
    const mudou = (e) => {
      const i = e.target;
      if (i.dataset.c) { let v = i.type === 'checkbox' ? i.checked : (i.type === 'number' || i.type === 'range') ? (i.value === '' ? (i.dataset.c === 'detalhe' ? null : 0) : +i.value) : i.value; por(i.dataset.c, v); guardar(); if (i.dataset.c === 'mapa') mapaPrevia = null; if (i.dataset.c === 'detalhe') { const b = J.el.querySelector('[data-i="det"]'); if (b) b.textContent = i.value; } if (i.dataset.c === 'sistema' || i.dataset.c === 'mapa') desenhar(); }
      else if (i.dataset.x != null) { const x = C.extras[+i.dataset.x]; if (!x) return; x[i.dataset.k] = i.dataset.k === 'opcoes' ? i.value.split('\n').map((s) => s.trim()).filter(Boolean) : i.value; guardar(); }
      else if (i.dataset.n != null) { const x = C.institutos[+i.dataset.n]; if (!x) return; x[i.dataset.k] = i.value; guardar(); }
      else if (i.dataset.osala) { selSala = i.value; desenhar(); }
      else if (i.dataset.modelo) { C.modelo = i.value === 'eixos' ? 'eixos' : 'classico'; C.passos = Object.assign({}, C.passos, NOMES_MODELO[C.modelo]); C.ordemOque = []; guardar(); desenhar(); }
      else if (i.dataset.cat) { C.catalogo = i.value.split('\n').map((l) => l.trim()).filter((l) => l.split('>').length >= 3); guardar(); }
      else if (i.dataset.q) { const q = Object.assign(qualidade(), { [i.dataset.q]: i.checked }); try { MapConfig.set({ qualidadeExt362: q }); } catch (e) { /* ignora */ } mapaPrevia = null; previa(true); }
      else if (i.dataset.og) regraOg('grupo', i.dataset.og, null, i.checked);
      else if (i.dataset.oo) regraOg('obj', i.dataset.g, i.dataset.oo, i.checked);
      else if (i.dataset.so) { const k = i.dataset.so, L = (C.salasOcultas || []).filter((x) => x !== k); if (i.checked) L.push(k); C.salasOcultas = L; guardar(); }
      else if (i.dataset.sb) { const k = i.dataset.sb, L = (C.semBotao || []).filter((x) => x !== k); if (i.checked) L.push(k); C.semBotao = L; guardar(); }
      else if (i.dataset.gt) { const t = i.dataset.gt; if (i.checked) C.grupoTipo[t] = i.dataset.e; else if (C.grupoTipo[t] === i.dataset.e) delete C.grupoTipo[t]; guardar(); desenhar(); }
      else if (i.dataset.en) { C.nomesEspec[i.dataset.en] = i.value; guardar(); }
      else if (i.dataset.e) { const ant = C.especificacao[i.dataset.e] || []; C.especificacao[i.dataset.e] = i.value.split('\n').map((l) => l.replace(/\s*\|.*$/, '').trim()).filter(Boolean).map((t) => { const a = ant.find((x) => x[0] === t); return [t, a ? a[1] : pistasDe(t)]; }); guardar(); }
    };
    el.addEventListener('input', (e) => { if (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && (e.target.type === 'text' || e.target.type === 'number' || e.target.type === 'range'))) mudou(e); });
    el.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox' || e.target.type === 'radio') { mudou(e); if (e.target.dataset.c === 'usar.mesa') desenhar(); } });
    desenhar();
    try { if (window.DB && DB.getAllMaps) DB.getAllMaps().then((l) => { mapasApp = (Array.isArray(l) ? l : []).map((m) => ({ id: m.id, nome: m.nome })); if (J && aba === 'inst') desenhar(); }).catch(() => { /* ignora */ }); } catch (e) { /* ignora */ }
  }
  /* [362ª] Configurações 3D › 🧩 Mapa das extensões: a qualidade do mapa gerado (texturas, sombras, efeitos) */
  setInterval(() => {
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      if (sh.querySelector('#mc-qext362')) return; const secs = sh.querySelectorAll('.mapconfig-section'); const ref = secs[secs.length - 1]; if (!ref) return;
      const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-qext362'; const q = qualidade();
      const ck2 = (k, t) => '<label style="display:flex;gap:6px;align-items:center;font-size:13px;margin:3px 0"><input type="checkbox" data-qext="' + k + '"' + (q[k] ? ' checked' : '') + '> ' + t + '</label>';
      d.innerHTML = '<h4>🧩 Mapa das extensões (qualidade)</h4>' + ck2('texturas', '🧱 Texturas: piso em placas, tijolo nas paredes, telhas, grama, madeira') + ck2('sombras', '🌗 Sombras: cantos das paredes e sombra dos prédios no chão') + ck2('efeitos', '✨ Efeitos: luz do sol, contraste e névoa na distância')
        + '<div style="font-size:12px;opacity:.75">Vale para os mapas gerados no 🧩 Construtor de extensões e no 🧊 Mapa simples (o visualizador leve das extensões desenha com isso).</div>';
      d.addEventListener('change', (e) => { const k = e.target.dataset.qext; if (!k) return; const o = Object.assign(qualidade(), { [k]: e.target.checked }); try { MapConfig.set({ qualidadeExt362: o }); } catch (er) { /* ignora */ } mapaPrevia = null; previa(true); });
      ref.parentNode.insertBefore(d, ref.nextSibling);
    });
  }, 900);
  /* entradas: 🧰 Ferramentas do mapa 2D e ➕ › Ferramentas do 3D */
  setInterval(() => {
    const MV = window.MapView, cont = MV && MV._container, tb = cont && cont.querySelector('#map-toolsidebar .map2d-toolsidebar-grid'); if (!tb || tb.querySelector('[data-act="construtor349"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn map2d-ptool-btn'; b.dataset.act = 'construtor349'; b.innerHTML = '🧩<span>Extensões</span>';
    b.title = '🧩 Construtor de extensões: gera (com um botão) os mapas e a configuração das extensões de navegador a partir do mapa aberto; nomes, passos, salas, lista da especificação, institutos e botões, com prévia';
    b.addEventListener('click', (e) => { e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); abrir(); }, true);
    tb.appendChild(b);
  }, 900);
  (function reg(n) { const F = window.Ferr344; if (F && F.botao) { F.botao({ id: 'construtor-ext', html: '🧩 Construtor de extensões', titulo: '🧩 Construtor de extensões: gera os mapas e a configuração das extensões de navegador a partir do mapa aberto (um botão gera tudo), com prévia do assistente', aoClicar: abrir }); return; } if (n < 200) setTimeout(() => reg(n + 1), 200); })(0);
  window.ConstrutorExtensoes349 = { guardar: () => guardar(), GRUPOS, ESPEC_PAD, CATALOGO_PAD, pistasDe, get SERVICOS_PREVIA() { return SERVICOS_PREVIA; }, get aba() { return aba; }, qualidade, passosOque: () => passosOque(), ocultosDe: (m, c) => ocultosDe(m || mapaAberto(), c), abrir, gerar, padrao, config, configDaExtensao, textoConfig, previa, desenhar, get _C() { return C; } };   /* [354ª] previa/desenhar: refazer depois de trocar nomes */
})();
