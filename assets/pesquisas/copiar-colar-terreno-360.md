# 202 · [360ª, lote G] Copiar/colar com o terreno (2D ↔ 3D) e a barra da ferramenta no Modo Edição do 3D

## O que o prompt pedia × o que entrou (js/copiar-terreno-360.js)
| Prompt ("prompt-IA copiar e colar com o terreno junto") | No app |
|---|---|
| células de ar explícitas × sólidas × intocadas | o subsolo do app só grava as ESCAVADAS (map.subsolo.celulas 'i,j,k'); o resto é terra. "mesclar" só acrescenta escavações; "substituir" deixa o destino igual à origem dentro da caixa (escava e aterra) |
| seleção 2D com extrusão vertical e auto-trim minY/maxY | a caixa do que foi copiado (ou a região ⬚) leva as colunas inteiras; o trim vem de graça (só existem as células gravadas); blocos (map.tijolos) dentro da caixa |
| clipboard relativo (dx, dy, dz) | posições relativas à caixa/célula de origem; a área de transferência dos objetos continua a mesma (MapView._clipboard) e vale nos dois sentidos |
| ghost verde/vermelho, BoxHelper e linhas de projeção | fantasma no 3D com o painel ⛰️ aberto: vermelho = escavação, verde = blocos, ciano = objetos, linha tracejada até o chão e até a mira |
| altura com Shift+roda ou Q/E | campo ΔY (e ΔX/ΔZ) no painel — Shift+roda e Q/E já têm outras funções no 3D do app (troca de objeto, subir/descer no voo) |
| Tween ao aplicar | não entrou: o motor reconstrói a cena depois de cada mudança do mapa; uma animação por bloco custaria mais do que ajuda |
| Ctrl+Z | passo próprio "Colar com terreno" / "Colar terreno" / "Recortar terreno" no histórico |
- Âncora: marcada ANTES de copiar (3D: ponto da mira, com a altura; 2D: clique, altura no campo). Ao colar no 3D, a âncora vai para o ponto da mira
  (x, y, z); no 2D, para o último ponto do mouse. Sem âncora, a altura é a mesma do mundo (pedido).
- O deslocamento é arredondado para a célula (1 m) quando há escavação, para objetos e buraco continuarem alinhados.
- Células que cairiam acima do chão (ΔY positivo demais) ficam de fora — escavação só existe abaixo do chão.

## Barra da ferramenta (3D, Modo Edição)
Mesma ideia das barras contextuais dos editores (a "Tool Settings"/"Options bar"): os controles do cabeçalho do 2D para a ferramenta ativa aparecem
numa barra flutuante logo abaixo da barra de seleção/copiar/colar — Parede: Espessura (compartilhada com o 2D) e A|B (faces no 3D); paredes
selecionadas: ⇆ e ⛓; Porta/Janela: dica e A|B; Blocos: tijolo/escavar/aterrar/rampa.

## Fontes
- Blender Manual — Tool Settings (opções da ferramenta ativa numa barra própria): https://docs.blender.org/manual/en/latest/interface/window_system/topbar.html
- three.js — Box3Helper (caixas de contorno do fantasma): https://threejs.org/docs/#api/en/helpers/Box3Helper
- Minecraft Wiki — Structure Block (copiar/colar regiões de blocos com deslocamento relativo): https://minecraft.wiki/w/Structure_Block
