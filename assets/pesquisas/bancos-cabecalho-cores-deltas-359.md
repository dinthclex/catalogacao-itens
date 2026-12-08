# 191. Banco em uso com duas confirmações, cabeçalhos "de cara", Selecionar este objeto, deltas exatos, campos de cor e recortar 3D → colar 2D — [359ª, lote A]

Pedidos (verbatim, trechos): "Deve ser possível excluir o banco em uso, com uma segunda tela de confirmação, além de uma primeira" ·
"O botão '🗄️ Bancos do app neste navegador (recuperar / excluir)' (na janela de troca de mapas) acaba por aparecer depois. Verifique se é
carregado depois" · "Eles devem aparecer de cara, mesmo enquanto estão sendo organizados [...] O que faz eles ir surgindo e não já aparecer
todos nas suas posições definitivas?" · "Ao clicar no botão 'Selecionar este objeto' [...] fechando a galeria, o ghost do objeto selecionado
já fique aparecendo." · "deve aceitar precisão como '-0,0225'" · "todos devem ter o botão 'De fábrica', 'copiar' [...] e 'colar'" ·
"o colar (no mapa 2D) acaba por não colar o que foi recortado por último no 'Ver em 3D'".

## Bancos (js/bancos-indexeddb-354.js, js/mapa-entrada.js)
- O botão dos bancos era posto por um `setInterval` de 500 ms (o módulo procurava a janela de troca de mapas e o inseria depois de
  "Excluir todos"): de 0 a 0,5 s de atraso. Agora ele está no próprio HTML da janela (mapa-entrada.js); o vigia antigo vê que já existe.
- Excluir o banco em uso: 1ª tela (o que tem + 💾 backup ali mesmo) → 2ª tela vermelha (marcar "Entendi" + 3 s). Fecha a conexão do app
  (o `onversionchange` de js/db.js fecha sozinha quando `deleteDatabase` é pedido), apaga e recarrega: o app começa vazio. As configurações
  continuam (espelho em `catalogacao_config_354`); "Configurações de fábrica" zera também essas.

## Cabeçalhos (js/cabecalho-imediato-359.js + js/cabecalho-estavel-357.js)
Por que surgem: o modelo HTML de cada cabeçalho só tem os botões básicos. ~15 módulos (cada um no seu arquivo) põem o seu botão quando
acham a fileira — quase todos por `setInterval` de 0,4–0,7 s — e dois reordenam a fileira a cada 0,5 s. O Ver em 3D monta o contêiner
inteiro a cada entrada e o desmonta ao sair (a Planta baixa idem ao trocar de tela), então cada entrada repete a montagem, mesmo com
tudo já carregado. Reescrever os ~15 módulos para porem os botões no HTML de origem seria o ideal, mas é muito código espalhado.
Solução genérica ("⚡ De cara", padrão): ao fim de cada montagem é guardada uma foto da fileira (ordem, tamanho e aparência calculada —
`getComputedStyle` — de cada botão, em `localStorage cab359`). Ao aparecer de novo, os que faltam viram moldes (sem id/classe/data-*,
para nenhum módulo confundir com o seu botão) já nos lugares finais; cada botão de verdade que chega entra no lugar do seu molde (um
`MutationObserver` reordena antes do quadro ser pintado). Botões fora da foto (ex.: um que entra visível e logo vai para a bandeja) ficam
fora da fileira até ela sossegar (1,5 s sem mudança). Clicar num molde: o clique vale quando o botão chega. Medido no teste: em todos os
quadros desde o 1º, mesmas posições do final (±2 px). Opções em ⚙️2D/⚙️3D: De cara · Esperar montar (357ª) · Sem controle.

## Selecionar este objeto (js/galeria-selecionar-objeto.js)
Causa: no 🧭 Modo Navegação, `MapView._setPTool` recusa ferramentas de edição — o tipo ficava escolhido mas a ferramenta Objetos não
armava e o ghost não aparecia. Agora passa ao Modo Desenho e a janela Objetos fica aberta com o item marcado.

## Deltas (js/correcoes-354b.js)
Arredondava a 1 mm (`Math.round(v*1000)/1000`) e o campo `type=number` (passo 0,01) era reescrito 1,5 s depois da última tecla (e um
valor intermediário como "-0," vale vazio). Agora: 6 casas, campo de texto com teclado decimal (vírgula ou ponto) e o campo em foco nunca é
reescrito (só depois das setas).

## Campos de cor (js/campos-cor-359.js) e parede "Sem cor" (js/parede-pintura-357.js)
↺ De fábrica usa o botão próprio do campo quando há ("Padrão", "↺ De fábrica"); senão acha no elemento as propriedades com aquela cor e
põe o valor de um objeto novo do mesmo tipo/modelo (sem valor: apaga a cor própria). ⧉/📋 usam `cor359.copiada` (+ área de transferência).
"Sem cor": a cor é guardada em `corGuardada359` e sai da parede (2D, 3D, exportação); outra opção a devolve.

## Recortar no 3D → colar no 2D (js/edicao-3d-selecao.js, js/clipboard-abas.js)
O 3D enchia `MapView._clipboard` sem carimbar a hora nem gravar o pacote (localStorage/área de transferência). No Ctrl+V, o 2D comparava
com o pacote gravado antes — se a página tinha sido recarregada, o carimbo de "aba" era outro e o pacote antigo era "mais novo" (o do 3D
tinha hora 0) e era adotado. Agora o 3D publica o pacote como o 2D.

## Camadas 3D ⇄ 2D (js/camadas-3d.js)
Já existia: mostrar/ocultar e travar são dados do mapa (sempre os mesmos nos dois); "atada ao 2D" (camada ativa, aba, pastas) ficava só
na janela Camadas do 3D. Agora o mesmo interruptor está nas ⚙️ Configurações 3D.
