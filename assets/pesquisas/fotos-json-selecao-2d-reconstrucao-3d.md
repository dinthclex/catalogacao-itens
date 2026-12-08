# Fotos em .json, seleção no 2D, reconstrução do 3D e exportação detalhada (304ª rodada)

Pedidos (verbatim, resumidos por tema):
- "deve ter uma opção para que, na versão exportada, só apareça os recursos disponíveis. [...] Por padrão, deve aparecer (como é atualmente)."
- "Sobre a janela do 'Simulador de corte - o que cada opção faz' os valores apresentados ali devem ser exatos, não aproximados."
- "o botão 'Adicionar foto' [...] deve poder carregar .json gerado pelo app." / "Deve ser ter um botão para exportar o json de uma foto específica"
  / "verificar o Organizar [...] para poder copiar/colar não só a foto mais as informações adicionadas a ela."
- "estando o botão 'Substituir' ativado [...] segurando o CTRL, eles deveriam 'unir' a seleção porém acabam sendo deselecionados." /
  "ao [...] pressionar 'M' [...] o delta X recebe algum valor, mesmo não tendo movido nada ainda."
- "mesmo ativando a opção 'A distância de renderização manda', os objetos não estam sendo renderizados até a distância [...] os pisos até são
  renderizados distantes, porém os pilares não." / explicações e rótulos da seção Desempenho 3D com botão, "por padrão desativado".
- "desativando a opção 'Grade de referência' [...] não está funcionando. Isto está acontecendo com outras opções também."
- Notificação quando a verificação de 20 min encontra arquivos novos.
- Exportação detalhada: botões do menu ❓ Ajuda; a lista não pode ser reconstruída a cada marcação; rótulos "On".

## 1. "Grade de referência" e as outras opções que remontam a cena

Causa encontrada (teste: desmarcar a grade → `GridHelper` continuava na cena): as opções que só valem montando a cena de novo (grade, tipo
de chão, sombras, luminárias, junção das paredes, destaques, vidros, low poly…) chamam `View3D._rebuildScene()`. Desde a 296ª esse método
passa pela atualização incremental (`js/atualizacao-incremental-3d.js`), que compara SÓ o mapa — como o mapa não tinha mudado, "nada a
fazer". Correção: o envoltório guarda um retrato da configuração do motor (`_config`, low poly, junção) a cada reconstrução completa; mudou
→ reconstrução completa; e quem muda configuração passa `{ completo: true }`. Testado: a grade sai da cena na hora.

## 2. Ctrl + clique e o ΔX "sem mover"

Reproduzido com um clique "humano" (o mouse anda 6–10 px entre apertar e soltar): o pointerdown num objeto ainda não selecionado começava um
arraste só dele; passando do limiar, ao soltar a seleção virava só aquele objeto (os outros eram desmarcados) e ele saía do lugar alguns
milímetros — o ΔX do rodapé mostrava isso. Três correções:
1. Ctrl (União) + pointerdown num elemento não selecionado: ele entra na seleção já ali, e o arraste com Ctrl move o grupo.
2. O limiar clique × arraste passou de 4 px do canvas para 4 px da tela (o canvas usa `devicePixelRatio`; com escala 125/150 % do Windows
   4 px do canvas eram menos de 3 px reais — o tremido de um clique).
3. Regiões de seleção (retângulo/laço/elipse) eram recalculadas só a partir das regiões; o que foi escolhido por clique sumia. Agora as
   regiões são aplicadas por cima da seleção por clique (`_selBase304`). Antes/depois conferidos com a base 303.

## 3. "A distância de renderização manda" × pilares

O que monta e desenha um objeto, em ordem: carregamento progressivo (SceneStreamer: pisos/vias/estruturas grandes na hora, o resto em
fila por distância até o raio de carga), setores (`od-setores.js`: só o setor da câmera), prédios de peças (`od-predio-runtime.js`: de fora,
só a casca), corte por bloco/objeto, limites por quadro. Pisos são "sempre montados"; pilares não — por isso "os pisos aparecem longe e os
pilares não". Com a distância mandando:
- setores: todo setor com caixa a até min(distância, Fim) fica ativo (antes, só o da câmera);
- prédios de peças SEM pele de vidro: lajes, pilares e vigas acima do chão são montados e desenhados vistos de fora até a distância (com
  pele de vidro, a casca opaca continua fazendo a fachada — não há como ver dentro);
- num mapa grande (o campus) a fila de montagem pode levar tempo: o aviso "🧱 Montando o cenário…" mostra o andamento.

## 4. Simulador do corte com os números do motor

Com o Ver em 3D aberto, o simulador lê do Engine3D: `_renderDistance()` (com a distância adaptativa), `camera3.far` (o Fim real — ex.: 96,1 m
e não os 100,8 m da fórmula automática), o corte = `min(distância, far)` (o mesmo do `_updateDistanceCulling`), `_cfgRes()`, tamanho do bloco,
raio de carga do SceneStreamer e as contagens reais do quadro (`_corteBlocosInfo`), atualizadas a cada 1,5 s.

## 5. Foto com as informações (.json)

Formato `{ formato: 'catalogacao-foto', versao: 1, fotos: [registro completo], items: [patrimônios marcados] }`. Importar: cópia no mapa
escolhido (id novo se já existir), posição no mapa só se for o mesmo mapa (senão vai para a 📦 Caixa), patrimônio marcado que não existe
aqui entra junto (mesmo id — a marcação continua apontando para ele). Copiar/colar no Organizar usa o mesmo pacote (memória + localStorage
+ área de transferência), aplicado na hora (com alterações pendentes, pede para aplicar antes).

## 6. Aviso de atualização

O nome do cache do service worker (`catalogo-vNNNN`) só muda quando os arquivos mudam. A cada abertura o app compara com o último visto
neste aparelho e, se mudou, mostra o aviso com "🗒️ Ver o que mudou" e grava no Log de eventos.

## 7. Exportação detalhada

Menus soltos no `<body>` (o popover do ❓) entram na lista ("Menu ❓ Ajuda"); controles dentro de um `<label>` aparecem pelo texto do
rótulo (seletor `label:has(#id)`, CSS `:has()`), nunca pelo value "on"; a lista é montada uma vez e só atualizada (linhas, contadores e
filtro), sem recriar o DOM.

## Fontes

- [CSS :has() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/:has)
- [Window: devicePixelRatio — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio)
- [Pointer events — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)
- [CacheStorage: keys() — MDN](https://developer.mozilla.org/en-US/docs/Web/API/CacheStorage/keys)
- [three.js GridHelper](https://threejs.org/docs/#api/en/helpers/GridHelper)
