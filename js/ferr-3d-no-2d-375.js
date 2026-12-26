/* js/ferr-3d-no-2d-375.js — [375ª, lote H] FERRAMENTAS DO "VER EM 3D" NA JANELA 🧰 FERRAMENTAS DO MAPA 2D (window.Ferr3dNo2d375)
 *
 * Pedido (verbatim): "Ao clicar em 'Adicionar' (para adicionar um outro botão à barra), além de todos os objetos do catálogo, deve aparecer todas
 * as ferramentas que aparecem no 'Verm em 3D', no botão lateral direito ('+'), no botão vertical 'Ferramentas'. Alguns deles, já aparecem na
 * janela 'Ferramentas'. Isso possibilitará poder se colocar qualquer um deles na janela 'Ferramentas'."
 * Causa: a lista do ＋ Adicionar só conhecia os botões removidos e o catálogo de objetos; a grade das Ferramentas do 3D só existe com o 3D aberto.
 *
 * O que faz: a lista das ferramentas do 3D (LISTA, a de fábrica, mais as que Bandejas347.todos() encontrar com o 3D aberto) vira botões 'f3d:<chave>'
 * que a distribuição da janela Ferramentas (js/botoeslayout.js + mapview.js) sabe acrescentar. Ao clicar no 2D:
 *  • o que não depende do cenário (Otimizações, Escritório, Anotador, Modos estudo, Modo simples, Construtor de extensões, Campos dos dispositivos,
 *    Importar objetos) abre ali mesmo, sobre o mapa 2D;
 *  • as outras precisam do cenário: entra no Ver em 3D do mapa aberto e aciona a ferramenta assim que ele estiver pronto (o title avisa).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ferr3dNo2d375) return;
  const LISTA = [
    ['id:v3d-otim337', '⚡', 'Otimizações', 'o que deixa o app e este mapa mais leves'],
    ['ferr:planta-controles', '🗺️', 'Planta', 'vista de cima do Ver em 3D'],
    ['ferr:dispositivos-simples', '🖧', 'Dispositivos', 'lista dos PCs, impressoras e racks do cenário; clicar leva até ele'],
    ['ferr:mostrar-tipos', '👁️', 'Mostrar', 'exibir ou ocultar paredes, pisos, telhado, forro, móveis…'],
    ['ferr:campos-disp', '🧾', 'Campos dos dispositivos', 'rótulos e campos da ficha dos dispositivos'],
    ['alvo:v3d-visualizar337', '👁️', 'Só visualizar', 'só olhar e andar pelo cenário, com o desenho otimizado'],
    ['ferr:exportar-cena', '📦', 'Exportar o mapa em 3D', 'mapa inteiro, abas, camadas ou a seleção'],
    ['txt:anotador', '🗒️', 'Anotador', 'bloco de notas; os documentos ficam neste mapa'],
    ['alvo:v3d-scripts', '🎬', 'Scripts', 'executar os scripts de automação'],
    ['alvo:v3d-console-scripts', '📜', 'Console', 'escrever e rodar scripts com a API do app'],
    ['alvo:v3d-ambiente', '🌦️', 'Ambiente', 'hora, dia, clima e velocidade do relógio'],
    ['alvo:v3d-etiquetas', '🏷️', 'Etiquetas', 'etiquetas autoadesivas nas superfícies'],
    ['alvo:v3d-cftv', '📹', 'CFTV', 'central das câmeras do cenário'],
    ['alvo:v3d-rede-antipassaros', '🕊️', 'Rede', 'rede anti-pássaros nas superfícies'],
    ['alvo:v3d-infra', '🏢', 'Infra', 'infraestrutura predial'],
    ['alvo:v3d-som', '🔊', 'Som', 'volume geral e por categoria'],
    ['alvo:v3d-acess', '♿', 'Acessibilidade', 'ondas e legendas de som, fluxo de ar e calor'],
    ['alvo:v3d-mascote', '🐑', 'Mascote', 'mascote assistente do cenário'],
    ['alvo:v3d-extenso', '🗺️', 'Extenso', 'mapa extenso: carregar só o que está perto'],
    ['alvo:v3d-esgoto', '🚽', 'Esgoto', 'desenhar a rede enterrada'],
    ['ferr:agua378', '💧', 'Água e esgoto', 'caminho da água, níveis, encher e esvaziar, registros, bombas e teste das peças'],
    ['ferr:roteiro378', '🧭', 'Itens do projeto', 'todas as peças do mapa por andar e sala: ir até cada uma, usar, testar e anotar defeito'],
    ['alvo:v3d-subsolo', '🕳️', 'Subsolo', 'ver o que está enterrado'],
    ['alvo:v3d-camadas', '🗂️', 'Camadas', 'mostrar, ocultar e bloquear camadas no 3D'],
    ['alvo:v3d-outliner', '🌳', 'Outliner', 'árvore com tudo o que há no cenário'],
    ['alvo:v3d-filme', '🎞️', 'Demonstração', 'filme de demonstração da construção'],
    ['alvo:v3d-filme-obra', '🏗️', 'Construção', 'construir o mapa pronto, passo a passo'],
    ['alvo:v3d-cinema', '🎥', 'Tour', 'tour pelo mapa com câmeras'],
    ['alvo:v3d-hud', '📊', 'HUD', 'mostrar ou ocultar as informações do 3D'],
    ['txt:escritório', '🏢', 'Escritório', 'documentos, planilhas, placas e imagens deste mapa'],
    ['txt:editor de vídeo diretor', '🎬', 'Editor de vídeo (Diretor)', 'linha do tempo do filme do mapa'],
    ['txt:importar objetos', '📥', 'Importar objetos', 'trazer um modelo .obj ou o .json de um objeto exportado'],
    ['ferr:modo-simples', '🧊', 'Modo simples', 'o mesmo mapa só em caixas'],
    ['ferr:construtor-ext', '🧩', 'Construtor de extensões', 'gera os mapas das extensões de navegador'],
    ['ferr:painel-depuracao', '🐞', 'Painel de depuração', 'fps, chamadas, triângulos e o que está na mira'],
    ['txt:modos estudo', '🔬', 'Modos estudo', 'todos os modos estudo do app'],
  ];
  const ferr = (id) => { const F = window.Ferr344, b = F && F._botoes && F._botoes.find((x) => x.id === id); if (b) b.aoClicar(); return !!b; };
  /* o que abre sobre o mapa 2D, sem o cenário */
  const NO_2D = {
    'id:v3d-otim337': () => window.ModoVisualizacao337 && (ModoVisualizacao337.abrirLista(), true),
    'txt:anotador': () => window.Anotador && Anotador.abrir && (Anotador.abrir({}), true),
    'txt:escritório': () => window.OfficeSuite && OfficeSuite.abrirEscritorio && (OfficeSuite.abrirEscritorio(), true),
    'txt:modos estudo': () => window.CentralEstudos374 && (CentralEstudos374.abrir(), true),
    'txt:importar objetos': () => window.ImportarObjetoCard && (ImportarObjetoCard.open({ onTestar: (files) => window.ObjImport && ObjImport.importFiles && ObjImport.importFiles(files), onConcluir: () => {} }), true),
    'ferr:modo-simples': () => { MapView._setPTool('modoSimples353'); return true; },
    'ferr:construtor-ext': () => ferr('construtor-ext'),
    'ferr:campos-disp': () => ferr('campos-disp'),
    'ferr:agua378': () => ferr('agua378'),
    'ferr:roteiro378': () => ferr('roteiro378'),
  };
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info' }); } catch (e) { /* ignora */ } };
  function itens() {
    const L = LISTA.map(([k, icone, nome, d]) => ({ k, icone, nome, d }));
    const V = window.View3D;   /* ferramentas novas que ainda não estão na lista de fábrica: aprendidas com o 3D aberto */
    if (V && V._container && V._container.isConnected && window.Bandejas347) try { Bandejas347.todos().forEach((x) => { if (L.some((y) => y.k === x.k || y.nome === x.nome.replace(/^\S+\s/, ''))) return; const m = /^(\S+)\s+(.+)$/.exec(x.nome) || [0, '🔧', x.nome]; L.push({ k: x.k, icone: m[1], nome: m[2], d: String(x.titulo || '').slice(0, 120) }); }); } catch (e) { /* ignora */ }
    return L;
  }
  const no2D = (k) => !!NO_2D[k];
  const def = (it) => ({ id: 'f3d:' + it.k, extra: true, icon: it.icone, label: it.nome, title: it.nome + ' (ferramenta do Ver em 3D): ' + it.d + (no2D(it.k) ? '' : ' — entra no Ver em 3D e abre a ferramenta') });
  const definir = (id) => { const k = String(id).slice(4), it = itens().find((x) => x.k === k); return it ? def(it) : null; };
  const catalogo = () => itens().map(def);
  function ativar(id) {
    const k = String(id).slice(4), it = itens().find((x) => x.k === k) || { nome: k };
    if (NO_2D[k]) { let ok = false; try { ok = NO_2D[k](); } catch (e) { console.warn('[Ferr3dNo2d375]', e); } if (!ok) toast('A ferramenta "' + it.nome + '" não está disponível.', 'warn'); return; }
    const mapa = window.MapView && MapView._map; if (!mapa) { toast('Abra um mapa para usar "' + it.nome + '".', 'warn'); return; }
    toast('Entrando no Ver em 3D para abrir "' + it.nome + '"…');
    Promise.resolve(App.openView3D(mapa.id)).catch(() => {});
    const t0 = performance.now(), iv = setInterval(() => {
      const V = window.View3D, pronto = V && V._container && V._container.isConnected && V._engine && V._engine._group && V._engine._group.children.length && window.Bandejas347;
      if (!pronto) { if (performance.now() - t0 > 120000) clearInterval(iv); return; }
      clearInterval(iv); setTimeout(() => { try { Bandejas347.acionar(k); } catch (e) { toast('Não deu para abrir "' + it.nome + '": ' + e.message, 'danger'); } }, 600);
    }, 250);
  }
  window.Ferr3dNo2d375 = { LISTA, itens, definir, catalogo, ativar, no2D };
})();
