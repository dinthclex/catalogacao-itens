# Construtor de extensões (Unidade, dois eixos, excluir/arrastar passos, qualidade do mapa) e botões em todo lugar — 362ª rodada, lote J

## Passos do assistente
- Hierarquia pedida: Unidade > Edificação > Ambiente > Posto de trabalho > Categoria / Serviço (modelo "clássico").
- Abordagem em dois eixos (modelo "dois eixos"), como nos catálogos de serviço de ITSM: **Onde** (árvore de localização: Unidade > Bloco >
  Ambiente > Posto, opcional) e **O quê** (catálogo de serviços: Área responsável > Categoria > Serviço / Ativo — ex.: TI > Hardware >
  Computador não liga). A localização segue a geometria do mapa (cada nível depende do anterior), por isso só o "O quê" é reordenável.
- Catálogo de exemplo: TI (Hardware, Rede e Internet, Software e sistemas, Impressão, Telefonia, Audiovisual), Manutenção predial (Elétrica,
  Hidráulica, Ar-condicionado, Civil e marcenaria), Limpeza e conservação, Segurança — editável (uma linha "Área > Categoria > Serviço").
- "Descrição" passa a ser um passo final próprio (com ou sem o passo do serviço); pode ficar fora da barra de passos (usar.descricao).
- Excluir passos = usar.<passo> = false (Ambiente, Posto, escolha do equipamento na mesa, Categoria/Área/Categoria do catálogo, Serviço,
  Descrição); "↺ Restaurar os passos" volta os excluídos, os nomes e a ordem de fábrica do modelo.
- Termos genéricos: "sistema de chamados" (Znuny, CAU, GLPI… como exemplos). As pastas das extensões continuam com o nome técnico
  (extensoes/extensao-znuny) para não quebrar extensões já instaladas.

## Qualidade do mapa das extensões
- O visualizador leve é WebGL puro (sem three.js), feito para PCs sem placa de vídeo. As texturas são procedurais no sombreador de
  fragmentos (sem imagens): placas de 60 cm no piso, tijolo (7,5 × 20 cm, juntas alternadas) nas paredes, telhas, grama em ruído de valor,
  veio de madeira. O tipo de superfície vai no canal alfa da cor do vértice (custo zero de memória).
- Sombras: oclusão no pé (0–50 cm) e no alto de cada andar das paredes; sombra dos prédios projetada no chão pela direção da luz
  (deslocamento = −L.xz/L.y × altura), até 16 prédios por mapa.
- Efeitos: luz quente, curva de contraste e névoa com transição suave (smoothstep).
- Configuração: Configurações 3D › 🧩 Mapa das extensões (qualidadeExt362) e a aba ⚡ Gerar do construtor; vai no mapa simples (ms.qualidade).

## Botões em todo lugar
- Espelho = um botão proxy que repassa o clique ao original e copia o estado (ligado/desligado, desabilitado); padrão "proxy/command" das
  barras de ferramentas personalizáveis (Office, navegadores).
- Reposicionar: segurar-e-arrastar (long press, 347ª) estendido às barras do mapa 2D; menu "Mover para" para janelas (espelha + oculta).
- Persistência por chave estável do botão: id, ou lugar (barra/janela pelo título) + rótulo (data-act/data-a/aria-label/título/texto).
