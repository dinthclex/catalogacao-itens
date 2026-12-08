# 165 — [350ª, lote A] Ficha do dispositivo, gestos de toque na Planta, empilhamento sem ciclo, preservar o 2D

## Gestos de toque na Planta (celular)
- Pointer Events tratam mouse, caneta e dedo pelo mesmo caminho; cada dedo tem um `pointerId` próprio. A Planta guarda os dedos num `Map` (id → posição): 1 dedo arrasta (depois de 6 px, para não confundir com toque), 2 dedos fazem pinça (zoom pela razão das distâncias), giro (ângulo entre os dedos) e arraste (ponto médio) ao mesmo tempo.
- `touch-action: none` no canvas enquanto a Planta está ligada: sem isso o navegador usa o gesto para rolar/ampliar a página e o app só recebe `pointercancel`.

## Empilhamento automático sem ciclo (gabinetes a 10,06 m)
- O apoio de um objeto é o topo do mais alto que se sobrepõe a ele no plano (AABB em XZ). Dois objetos sobrepostos na planta (o centro de um dentro da pegada do outro, como ao colar ou duplicar no mesmo lugar) viravam apoio um do outro; como cada movimento recalcula quem mudou, cada clique fazia um subir sobre o outro (teste: 2 gabinetes sobre uma mesa chegaram a 15,9 m em 20 recálculos; com a correção ficam em 0,75 e 1,12 m).
- Correção: o "grafo de apoio" tem de ser acíclico — um candidato só serve de apoio se, descendo pela cadeia de apoios dele, não se chega ao próprio objeto. Ao abrir o mapa, elevações automáticas que não batem com o topo de nenhum apoio possível são refeitas.

## Bolinha cinza no 2D
- Era o selo de estado do sistema elétrico (carga sem energia = cinza `#41464d`), desenhado no canto de todo objeto que é carga (PC, monitor…), mesmo sem nenhum circuito no mapa. Sem projeto elétrico, carga sem energia não ganha mais o selo.

## Contraste do "✕ Fechar"
- WCAG 2.1, critério 1.4.11 (contraste de componentes ≥ 3:1) e 1.4.3 (texto ≥ 4,5:1): botão claro sobre o véu cinza não atendia. Vermelho `#dc2626` com texto branco ≈ 4,8:1.

## Preservar a tela do 2D
- Ir ao 3D desmonta a tela do mapa; o painel da galeria é tirado do DOM sem ser destruído (um nó removido mantém o conteúdo e o estado) e recolocado; `scrollTop` precisa ser reaplicado depois de o nó voltar e ter altura (por isso em `requestAnimationFrame` e de novo 250 ms depois).
- A vista do 2D (centro e zoom) passa a ser gravada enquanto se usa o mapa, nas chaves de configuração que já existiam (guardadas no IndexedDB), e no `pagehide` — evento mais confiável que `unload`/`beforeunload` para gravar ao sair ou recarregar.

## Fontes
- MDN — Pointer events: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events
- MDN — Multi-touch interaction (pinça com Pointer Events): https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction
- MDN — touch-action: https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action
- MDN — Window: pagehide event: https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event
- MDN — Element.scrollTop: https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollTop
- W3C — WCAG 2.1, 1.4.3 Contrast (Minimum): https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
- W3C — WCAG 2.1, 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html
