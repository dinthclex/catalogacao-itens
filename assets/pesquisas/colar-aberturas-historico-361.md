# 204 — [361ª, lote B] Colar com portas e janelas, "colar no lugar", histórico na ordem e janelas de propriedades que não pulam

## Colar a parede com (ou sem) as portas e janelas
- Referências: editores de planta (SketchUp, Revit, Sweet Home 3D) tratam portas/janelas como *hospedadas* na parede: copiar a parede leva as
  aberturas; em editores gráficos (Figma, Inkscape) existe o "colar especial" (*Paste special*, Ctrl+Shift+V) ao lado do colar normal.
- Decisão: copiar uma parede guarda também as portas/janelas presas a ela, **marcadas à parte** (`anexo361`). Ctrl+V cola só a parede (o colar
  normal pedido); **Ctrl+Shift+V** (ou 📋🚪 no 2D, 📥🚪 no 3D) cola a parede e as aberturas **presas à parede nova**, no mesmo ponto ao longo dela
  (`posAoLongoDaParede`). Recortar = mover: as aberturas vão junto e voltam no colar do recorte. Porta/janela selecionada junto com a parede
  vai presa também no colar normal (antes ela colava solta).

## Colar no lugar quando algo está à vista
- Já existia desde a 354ª (Configurações 2D › 🌐 Geral › 📋 Onde colar; padrão "inteligente", o comportamento do Figma/Inkscape: *paste in place*
  quando o original está visível, senão no centro da vista). Quem tinha desmarcado o antigo "Colar na mesma posição" (255ª) ficava, sem saber,
  com a regra "o eixo acompanha a câmera". O padrão é reaplicado uma vez (aviso na tela).

## Histórico sequencial no 3D
- Causa do relato (rotação → excluir janela → Ctrl+Z devolve a janela sem a rotação): o botão "🗑️ Excluir janela" do cartão do 3D excluía
  **sem passo no histórico**. O Ctrl+Z desfazia o passo anterior (a rotação, registrado pela janela de propriedades), cujo desfazer recoloca a
  "foto de antes" da janela — como ela não existia mais, era recriada sem a rotação.
- Correção: a exclusão pelo cartão (e pela lista das Configurações do 3D) vira passo; o passo do 🗑️ Apagar entra antes da reconstrução da
  cena; e as mudanças pendentes de uma janela de propriedades (campo ainda sem `change`) viram passo **na hora** em que se clica/tecla fora
  dela, antes de excluir e antes de desfazer/refazer (padrão *command pattern* com *flush* dos comandos em aberto).

## Janela de propriedades sem pular
- O conteúdo das janelas é remontado (`innerHTML`) por muitas opções; ao trocar, a rolagem encostava no topo e o foco caía no corpo da página.
- Um observador de mutações (roda antes do desenho da tela) devolve a rolagem de cada área rolável, as seções abertas e o campo em foco —
  vale para todas as janelas, 2D e 3D. A seção 🕳️ Aberturas da parede não se refazia enquanto o **botão clicado** tinha o foco (a proteção era
  para quem digita): agora só um campo em edição a segura. O Gravador de passos ganhou "diagnostico-painel-refeito" e "diagnostico-painel-parede".
