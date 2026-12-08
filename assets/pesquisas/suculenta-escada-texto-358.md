# 189. Suculenta por cima do vaso, intradorso até o degrau de cima e o gizmo do Texto (esticar × caixa) — [358ª, lote C]

Pedidos (verbatim): "ajeite o desenho da planta de modo que não cruze o vaso. Atualmente, a planta salta pela lateral do vaso em vez de por
cima." · "assim como tem a opção 'Intradorso liso até a quina do degrau mais baixo (sem cortar no chão)', deve ter uma opção para a um
intredorso até o degrau de cima." · "ao redimensionar pelo gizmo deve ter dois tipos: o atual, que estica o texto; e um outro que apenas
define a caixa onde e texto vai ser acomodado [...] Deve ter algum botão para retomar o aspecto do texto".

## Suculenta (js/objetos/od-mobiliario.js › planta, tipo 'suculenta')
Causa: cada folha era girada com um Euler XYZ (rx aplicado no eixo X do mundo depois do ry): as folhas viradas para −z inclinavam para baixo
e atravessavam a parede do vaso. Agora a geometria da folha é inclinada para cima no próprio plano (rotateX, depois rotateY), nasce dentro
da boca (raio ≤ 45 % da boca, logo abaixo da borda) e sobe pelo menos 20° — passa por cima da borda. Teste: nenhum vértice verde fora do raio
da boca abaixo da altura da borda.

## Escada (js/objecttypes/escada.js › perfilLance)
`obj.escadaIntradorsoTopo`: no trecho que termina num degrau (não num patamar), o fundo liso (a mesma reta paralela aos degraus, com a
espessura perpendicular ou vertical) segue além do último degrau até a altura da pisada dele: a escada termina em cima numa quina (a ponta
que encosta na laje de cima). Combina com a "até a quina do degrau mais baixo".

## Texto (js/texto-gizmo-358.js)
- `texto3d.modoGizmo358 = 'caixa'`: no gizmo, a largura da caixa ÷ escalaX = `boxWidth` (largura da quebra, na unidade do texto); a escala
  das letras não muda; o texto é ancorado no canto de cima à esquerda da caixa; a altura vem das linhas. O rascunho usa uma cópia dos
  parâmetros: o objeto só muda ao concluir o gizmo (como antes).
- "↺ Desesticar": escalaX = escalaZ (mantém a altura das letras); com Shift, as duas voltam a 1 (tamanho original).
